const encoder = new TextEncoder();
const COOKIE = "unsaid_session";
const SESSION_SECONDS = 60 * 60 * 24 * 30;
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const fail = (message, status = 400) => json({ error: message }, status);
const randomHex = (bytes = 32) => [...crypto.getRandomValues(new Uint8Array(bytes))].map(v => v.toString(16).padStart(2, "0")).join("");
const digest = async value => [...new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))].map(v => v.toString(16).padStart(2, "0")).join("");
const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const emailNorm = value => text(value, 254).toLowerCase();
const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const parseBody = async request => { try { const v = await request.json(); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const cookie = (value, maxAge = SESSION_SECONDS) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const getCookie = request => request.headers.get("cookie")?.split(";").map(v => v.trim()).find(v => v.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || "";
const sameOrigin = request => !request.headers.get("origin") || request.headers.get("origin") === new URL(request.url).origin;

async function passwordHash(password, salt = randomHex(16)) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: 310000, hash: "SHA-256" }, key, 256);
  return { salt, hash: [...new Uint8Array(bits)].map(v => v.toString(16).padStart(2, "0")).join("") };
}
async function currentUser(request, env) {
  const raw = getCookie(request);
  if (!raw) return null;
  const session = await env.DB.prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?").bind(await digest(raw)).first();
  if (!session || session.expires_at < Date.now()) {
    if (session) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await digest(raw)).run();
    return null;
  }
  return env.DB.prepare("SELECT id, email, name, role FROM users WHERE id = ?").bind(session.user_id).first();
}
async function allowAttempts(request, env, bucket, limit=10) {
  const ip=request.headers.get("cf-connecting-ip")||"unknown", minute=Math.floor(Date.now()/60000), key=await digest(`${bucket}:${ip}:${minute}`);
  await env.DB.prepare("DELETE FROM rate_limits WHERE minute_bucket < ?").bind(minute-10).run();
  await env.DB.prepare("INSERT INTO rate_limits(key,minute_bucket,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=count+1").bind(key,minute).run();
  const row=await env.DB.prepare("SELECT count FROM rate_limits WHERE key=?").bind(key).first();
  return Number(row?.count||0)<=limit;
}
async function issueSession(user, env) {
  const token = randomHex();
  const expires = Date.now() + SESSION_SECONDS * 1000;
  await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(await digest(token), user.id, expires).run();
  return cookie(token);
}
async function sendEmail(env, to, subject, html) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) throw new Error("Email delivery is not configured");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, html })
  });
  if (!response.ok) throw new Error("Email delivery failed");
}
const codeHtml = (purpose, code) => `<div style="font-family:Arial,sans-serif"><h2>${purpose}</h2><p>Your verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>This code expires in 10 minutes. If you did not request it, ignore this email.</p></div>`;
async function sendCode(env, user, purpose) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const expires = Date.now() + 10 * 60 * 1000;
  await env.DB.prepare("DELETE FROM email_codes WHERE user_id=? AND purpose=?").bind(user.id, purpose).run();
  await env.DB.prepare("INSERT INTO email_codes(user_id,purpose,code_hash,expires_at) VALUES(?,?,?,?)").bind(user.id, purpose, await digest(`${user.id}:${purpose}:${code}`), expires).run();
  await sendEmail(env, user.email, purpose === "verify" ? "Verify your Unsaid account" : "Reset your Unsaid password", codeHtml(purpose === "verify" ? "Verify your email" : "Reset your password", code));
}
async function verifyCode(env, user, purpose, code) {
  const row = await env.DB.prepare("SELECT code_hash,expires_at,attempts FROM email_codes WHERE user_id=? AND purpose=?").bind(user.id, purpose).first();
  if (!row || row.expires_at < Date.now() || row.attempts >= 5) return false;
  const valid = await digest(`${user.id}:${purpose}:${code}`) === row.code_hash;
  if (!valid) await env.DB.prepare("UPDATE email_codes SET attempts=attempts+1 WHERE user_id=? AND purpose=?").bind(user.id, purpose).run();
  else await env.DB.prepare("DELETE FROM email_codes WHERE user_id=? AND purpose=?").bind(user.id, purpose).run();
  return valid;
}
async function oauth(request, env, url, provider, callback) {
  const prefix=provider.toUpperCase();
  const clientId=env[`${prefix}_CLIENT_ID`], clientSecret=env[`${prefix}_CLIENT_SECRET`];
  if(!clientId||!clientSecret)return fail(`${provider} sign-in is not configured in Cloudflare.`,503);
  const redirectUri=`${url.origin}/api/auth/oauth/${provider}/callback`;
  if(!callback){
    const state=randomHex(),verifier=b64url(crypto.getRandomValues(new Uint8Array(32)));
    const challenge=b64url(await crypto.subtle.digest("SHA-256",encoder.encode(verifier)));
    await env.DB.prepare("INSERT INTO oauth_transactions(state_hash,provider,verifier,expires_at) VALUES(?,?,?,?)").bind(await digest(state),provider,verifier,Date.now()+10*60*1000).run();
    const target=provider==="google"?new URL("https://accounts.google.com/o/oauth2/v2/auth"):new URL("https://www.facebook.com/v19.0/dialog/oauth");
    const authParams={client_id:clientId,redirect_uri:redirectUri,response_type:"code",scope:provider==="google"?"openid email profile":"email,public_profile",state};
    if(provider==="google"){authParams.code_challenge=challenge;authParams.code_challenge_method="S256";}
    target.search=new URLSearchParams(authParams);
    return new Response(null,{status:302,headers:{location:target.toString(),"set-cookie":`unsaid_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,"cache-control":"no-store"}});
  }
  const state=url.searchParams.get("state")||"", code=url.searchParams.get("code")||"", stateCookie=request.headers.get("cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith("unsaid_oauth_state="))?.split("=")[1]||"";
  const tx=await env.DB.prepare("SELECT provider,verifier,expires_at FROM oauth_transactions WHERE state_hash=?").bind(await digest(state)).first();
  await env.DB.prepare("DELETE FROM oauth_transactions WHERE state_hash=?").bind(await digest(state)).run();
  if(!tx||tx.provider!==provider||tx.expires_at<Date.now()||!code||!stateCookie||stateCookie!==state)return new Response(null,{status:302,headers:{location:`${url.origin}/?oauth=failed`,"set-cookie":"unsaid_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"}});
  const tokenParams={client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,code};
  const tokenResponse=provider==="google"
    ? await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({...tokenParams,grant_type:"authorization_code",code_verifier:tx.verifier})})
    : await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${new URLSearchParams(tokenParams)}`);
  if(!tokenResponse.ok)return new Response(null,{status:302,headers:{location:`${url.origin}/?oauth=failed`}});
  const token=await tokenResponse.json();
  const profileUrl=provider==="google"?"https://www.googleapis.com/oauth2/v2/userinfo":"https://graph.facebook.com/me?fields=id,name,email";
  const profileResponse=await fetch(profileUrl,{headers:{authorization:`Bearer ${token.access_token}`}});
  if(!profileResponse.ok)return new Response(null,{status:302,headers:{location:`${url.origin}/?oauth=failed`}});
  const profile=await profileResponse.json(),email=emailNorm(profile.email);
  if(!isEmail(email)||(provider==="google"&&profile.verified_email===false))return new Response(null,{status:302,headers:{location:`${url.origin}/?oauth=failed`}});
  let user=await env.DB.prepare("SELECT id,email,name,role FROM users WHERE email=?").bind(email).first();
  if(!user){const id=crypto.randomUUID(),pw=await passwordHash(randomHex());const admins=(env.ADMIN_EMAILS||"").split(",").map(emailNorm);const role=admins.includes(email)?"admin":"user";await env.DB.prepare("INSERT INTO users(id,email,name,password_hash,password_salt,verified,role,created_at) VALUES(?,?,?,?,?,1,?,?)").bind(id,email,text(profile.name,100)||email.split("@")[0],pw.hash,pw.salt,role,Date.now()).run();user={id,email,name:text(profile.name,100),role};}
  else await env.DB.prepare("UPDATE users SET verified=1 WHERE id=?").bind(user.id).run();
  const sessionCookie=await issueSession(user,env);
  const headers=new Headers({location:`${url.origin}/?oauth=complete`,"cache-control":"no-store"});headers.append("set-cookie",sessionCookie);headers.append("set-cookie","unsaid_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");return new Response(null,{status:302,headers});
}
async function api(request, env, url) {
  const method = request.method;
  const path = url.pathname;
  if(Number(request.headers.get("content-length")||0)>20000)return fail("Request is too large.",413);
  if (method !== "GET" && !sameOrigin(request)) return fail("Cross-origin request blocked", 403);
  if (path === "/api/auth/signup" && method === "POST") {
    if(!(await allowAttempts(request,env,"signup",5)))return fail("Too many attempts. Please try again later.",429);
    const b = await parseBody(request), email = emailNorm(b.email), name = text(b.full_name, 100), password = typeof b.password === "string" ? b.password : "";
    if (!isEmail(email) || password.length < 10 || password.length > 256 || !name) return fail("Enter a valid email, name, and password of at least 10 characters.");
    if (!env.RESEND_API_KEY || !env.MAIL_FROM) return fail("Email verification is not configured yet.", 503);
    const exists = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if (exists) return fail("An account with this email may already exist. Try signing in.", 409);
    const id = crypto.randomUUID(), pw = await passwordHash(password);
    const admins = (env.ADMIN_EMAILS || "").split(",").map(value => emailNorm(value));
    const role = admins.includes(email) ? "admin" : "user";
    await env.DB.prepare("INSERT INTO users(id,email,name,password_hash,password_salt,verified,role,created_at) VALUES(?,?,?,?,?,0,?,?)").bind(id,email,name,pw.hash,pw.salt,role,Date.now()).run();
    try { await sendCode(env, { id, email }, "verify"); } catch { await env.DB.prepare("DELETE FROM users WHERE id=?").bind(id).run(); return fail("Could not send the verification email. Please try again later.", 503); }
    return json({ requires_verification: true, verification_token: email });
  }
  if (path === "/api/auth/verify" && method === "POST") {
    if(!(await allowAttempts(request,env,"verify",8)))return fail("Too many attempts. Please try again later.",429);
    const b = await parseBody(request), email = emailNorm(b.verification_token), code = text(b.code, 6);
    const user = await env.DB.prepare("SELECT id,email,name,role,verified FROM users WHERE email=?").bind(email).first();
    if (!user || !/^\d{6}$/.test(code) || !(await verifyCode(env,user,"verify",code))) return fail("That verification code is invalid or expired.", 400);
    await env.DB.prepare("UPDATE users SET verified=1 WHERE id=?").bind(user.id).run();
    return json({ ok:true },200,{"set-cookie":await issueSession(user,env)});
  }
  if (path === "/api/auth/login" && method === "POST") {
    if(!(await allowAttempts(request,env,"login",10)))return fail("Too many sign-in attempts. Please try again later.",429);
    const b = await parseBody(request), email=emailNorm(b.email), password=typeof b.password==="string"?b.password:"";
    const user=await env.DB.prepare("SELECT id,email,name,role,password_hash,password_salt,verified FROM users WHERE email=?").bind(email).first();
    if (!user || (await passwordHash(password,user.password_salt)).hash !== user.password_hash) return fail("Invalid email or password.",401);
    if (!user.verified) return fail("Please verify your email before signing in.",403);
    return json({ok:true,user:{id:user.id,email:user.email,name:user.name,role:user.role}},200,{"set-cookie":await issueSession(user,env)});
  }
  if (path === "/api/auth/me" && method === "GET") {
    const user=await currentUser(request,env);
    return user?json({user:{id:user.id,email:user.email,name:user.name,role:user.role}}):json({user:null},401);
  }
  if (path === "/api/auth/logout" && method === "POST") {
    const raw=getCookie(request); if(raw) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(raw)).run();
    return json({ok:true},200,{"set-cookie":cookie("",0)});
  }
  if (path === "/api/auth/forgot" && method === "POST") {
    if(!(await allowAttempts(request,env,"forgot",5)))return fail("Too many attempts. Please try again later.",429);
    const b=await parseBody(request), email=emailNorm(b.email), user=await env.DB.prepare("SELECT id,email,name,role FROM users WHERE email=?").bind(email).first();
    if(user&&env.RESEND_API_KEY&&env.MAIL_FROM)try{await sendCode(env,user,"reset")}catch{}
    return json({ok:true,message:"If an account exists for that address, a reset code has been sent."});
  }
  if (path === "/api/auth/reset" && method === "POST") {
    if(!(await allowAttempts(request,env,"reset",8)))return fail("Too many attempts. Please try again later.",429);
    const b=await parseBody(request), email=emailNorm(b.email), code=text(b.code,6), password=typeof b.password==="string"?b.password:"", user=await env.DB.prepare("SELECT id,email,name,role FROM users WHERE email=?").bind(email).first();
    if(!user||password.length<10||password.length>256||!(await verifyCode(env,user,"reset",code)))return fail("Reset code is invalid or expired, or the new password is too short.");
    const pw=await passwordHash(password); await env.DB.prepare("UPDATE users SET password_hash=?,password_salt=? WHERE id=?").bind(pw.hash,pw.salt,user.id).run();
    await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(user.id).run(); return json({ok:true});
  }
  const oauthMatch=path.match(/^\/api\/auth\/oauth\/(google|facebook)(\/callback)?$/);
  if(oauthMatch&&method==="GET")return oauth(request,env,url,oauthMatch[1],Boolean(oauthMatch[2]));
  if(path==="/api/companion"&&method==="POST")return fail("The AI companion is not configured yet. Please use the support information on this page.",503);

  if (path === "/api/moods" && method === "GET") {
    const user=await currentUser(request,env); if(!user)return fail("Sign in required",401);
    const {results=[]}=await env.DB.prepare("SELECT id,mood,day_rating,healthy,sleep,hydration,note,created_at FROM moods WHERE user_id=? ORDER BY created_at DESC LIMIT 365").bind(user.id).all(); return json(results);
  }
  if (path === "/api/moods" && method === "POST") {
    const user=await currentUser(request,env); if(!user)return fail("Sign in required",401);
    const b=await parseBody(request); if(!text(b.mood,30))return fail("A mood is required.");
    const id=text(b.id,80)||crypto.randomUUID();
    await env.DB.prepare("INSERT INTO moods(id,user_id,mood,day_rating,healthy,sleep,hydration,note,created_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id,user_id) DO UPDATE SET mood=excluded.mood,day_rating=excluded.day_rating,healthy=excluded.healthy,sleep=excluded.sleep,hydration=excluded.hydration,note=excluded.note,created_at=excluded.created_at").bind(id,user.id,text(b.mood,30),Number(b.day_rating)||null,text(b.healthy,80)||null,Number(b.sleep)||null,Number(b.hydration)||null,text(b.note,1500)||null,Number(b.created_at)||Date.now()).run(); return json({ok:true,id});
  }
  if (path.startsWith("/api/moods/") && method === "DELETE") {
    const user=await currentUser(request,env); if(!user)return fail("Sign in required",401);
    const id=decodeURIComponent(path.slice("/api/moods/".length)); await env.DB.prepare("DELETE FROM moods WHERE id=? AND user_id=?").bind(id,user.id).run(); return json({ok:true});
  }
  if (path === "/api/moods" && method === "DELETE") {
    const user=await currentUser(request,env); if(!user)return fail("Sign in required",401); await env.DB.prepare("DELETE FROM moods WHERE user_id=?").bind(user.id).run(); return json({ok:true});
  }
  if (path === "/api/quiet-journal" && method === "GET") {
    const user=await currentUser(request,env); if(!user)return fail("Sign in required",401); const row=await env.DB.prepare("SELECT body,updated_at FROM quiet_journals WHERE user_id=?").bind(user.id).first(); return json({body:row?.body||"",updated_at:row?.updated_at||null});
  }
  if (path === "/api/quiet-journal" && method === "PUT") {
    const user=await currentUser(request,env); if(!user)return fail("Sign in required",401); const b=await parseBody(request); if(typeof b.body!=="string"||b.body.length>1500)return fail("Reflection must be 1,500 characters or fewer."); await env.DB.prepare("INSERT INTO quiet_journals(user_id,body,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET body=excluded.body,updated_at=excluded.updated_at").bind(user.id,b.body,Date.now()).run(); return json({ok:true});
  }
  if (path === "/api/stories" && method === "GET") {
    const {results=[]}=await env.DB.prepare("SELECT id,name,title,category,body,created_at,status FROM stories WHERE status='approved' ORDER BY created_at DESC LIMIT 100").all();
    for (const story of results) { const rows=await env.DB.prepare("SELECT id,name,body,created_at FROM story_comments WHERE story_id=? ORDER BY created_at").bind(story.id).all(); story.comments=(rows.results||[]).map(c=>({...c,createdAt:c.created_at})); }
    return json(results);
  }
  if (path === "/api/stories" && method === "POST") {
    const b=await parseBody(request), id=crypto.randomUUID(), name=text(b.name,40), title=text(b.title,90), category=text(b.category,60), body=text(b.body,3000); if(title.length<1||body.length<30)return fail("A title and at least 30 characters are required."); await env.DB.prepare("INSERT INTO stories(id,name,title,category,body,status,comments,created_at) VALUES(?,?,?,?,?,'pending','[]',?)").bind(id,name,title,category,body,Date.now()).run(); return json({ok:true,id},201);
  }
  if (path.startsWith("/api/stories/") && path.endsWith("/comments") && method === "POST") {
    const id=decodeURIComponent(path.split("/")[3]),b=await parseBody(request),name=text(b.name,40),body=text(b.body,800); if(body.length<3)return fail("Reply must be at least 3 characters."); const post=await env.DB.prepare("SELECT id FROM stories WHERE id=? AND status='approved'").bind(id).first(); if(!post)return fail("Story not found",404); const comment={id:crypto.randomUUID(),name,body,createdAt:Date.now()}; await env.DB.prepare("INSERT INTO story_comments(id,story_id,name,body,created_at) VALUES(?,?,?,?,?)").bind(comment.id,id,name,body,comment.createdAt).run(); return json({ok:true,comment},201);
  }
  if (path === "/api/admin/stories" && method === "GET") {
    const user=await currentUser(request,env); if(!user||user.role!=="admin")return fail("Administrator access required",403); const {results=[]}=await env.DB.prepare("SELECT id,name,title,category,body,status,created_at FROM stories ORDER BY created_at DESC LIMIT 500").all();
    for (const story of results) { const rows=await env.DB.prepare("SELECT id,name,body,created_at FROM story_comments WHERE story_id=? ORDER BY created_at").bind(story.id).all(); story.comments=(rows.results||[]).map(c=>({...c,createdAt:c.created_at})); }
    return json(results);
  }
  const adminMatch=path.match(/^\/api\/admin\/stories\/([^/]+)$/);
  if(adminMatch && method==="PATCH") { const user=await currentUser(request,env); if(!user||user.role!=="admin")return fail("Administrator access required",403); const b=await parseBody(request),status=text(b.status,20); if(!["approved","rejected"].includes(status))return fail("Invalid moderation status"); await env.DB.prepare("UPDATE stories SET status=? WHERE id=?").bind(status,decodeURIComponent(adminMatch[1])).run(); return json({ok:true}); }
  if(adminMatch && method==="DELETE") { const user=await currentUser(request,env); if(!user||user.role!=="admin")return fail("Administrator access required",403); await env.DB.prepare("DELETE FROM stories WHERE id=?").bind(decodeURIComponent(adminMatch[1])).run(); return json({ok:true}); }
  const commentMatch=path.match(/^\/api\/admin\/stories\/([^/]+)\/comments\/([^/]+)$/);
  if(commentMatch && method==="DELETE") { const user=await currentUser(request,env); if(!user||user.role!=="admin")return fail("Administrator access required",403); await env.DB.prepare("DELETE FROM story_comments WHERE story_id=? AND id=?").bind(decodeURIComponent(commentMatch[1]),decodeURIComponent(commentMatch[2])).run(); return json({ok:true}); }
  return fail("Not found",404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await api(request, env, url); }
      catch (error) { console.error("Worker request failed", error?.name || "Error"); return fail("The service is temporarily unavailable.", 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
