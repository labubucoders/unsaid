const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const config = JSON.parse(fs.readFileSync(path.join(root, "seo-site.json"), "utf8"));
if (!config.siteUrl || config.siteUrl === "https://YOUR-DOMAIN.com") {
  throw new Error("Set seo-site.json siteUrl to the verified production HTTPS origin before building SEO files.");
}
const parsedOrigin = new URL(config.siteUrl);
if (parsedOrigin.protocol !== "https:" || parsedOrigin.pathname !== "/" || parsedOrigin.search || parsedOrigin.hash) {
  throw new Error("seo-site.json siteUrl must be a production HTTPS origin with no path, query, or fragment.");
}
const origin = config.siteUrl.replace(/\/$/, "");
// Replace the explicit placeholder in every page when the real site URL is configured.
for (const name of fs.readdirSync(root).filter(name => name.endsWith(".html"))) {
  const file = path.join(root, name);
  const source = fs.readFileSync(file, "utf8");
  if (config.siteUrl !== "https://YOUR-DOMAIN.com" && source.includes("https://YOUR-DOMAIN.com")) {
    fs.writeFileSync(file, source.replaceAll("https://YOUR-DOMAIN.com", origin));
  }
}
const routes = fs.readdirSync(root).filter(name => name.endsWith(".html") && name !== "404.html" && !/name=["\']robots["\'][^>]*content=["\']noindex/i.test(fs.readFileSync(path.join(root, name), "utf8"))).sort();
const urls = routes.map(name => ({ name, url: origin + (name === "index.html" ? "/" : "/" + name) }));
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(x => `  <url><loc>${x.url}</loc></url>`).join("\n")}\n</urlset>\n`;
fs.writeFileSync(path.join(root, "sitemap.xml"), xml);
fs.writeFileSync(path.join(root, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n\nUser-agent: GPTBot\nAllow: /\nDisallow: /api/\nUser-agent: OAI-SearchBot\nAllow: /\nDisallow: /api/\nUser-agent: ChatGPT-User\nAllow: /\nDisallow: /api/\nUser-agent: ClaudeBot\nAllow: /\nDisallow: /api/\nUser-agent: PerplexityBot\nAllow: /\nDisallow: /api/\nUser-agent: Google-Extended\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
const lines = ["# Unsaid", "", "Student wellbeing and support resources for students in India. The site offers reflection tools, practical self-guided resources, community content, and routes to human support. It is not a diagnostic, treatment, or emergency service.", "", "## Main pages", ...urls.map(x => `- [${x.name === "index.html" ? "Home" : x.name.replace(/\.html$/, "").replaceAll("-", " ")} ](${x.url})`)];
fs.writeFileSync(path.join(root, "llms.txt"), lines.join("\n") + "\n");
const full = ["# Unsaid: full page guide", "", ...urls.map(({name,url}) => { const s=fs.readFileSync(path.join(root,name),"utf8"); const title=(s.match(/<title[^>]*>(.*?)<\/title>/is)||[])[1]||name; const desc=(s.match(/<meta[^>]+name=[\"']description[\"'][^>]+content=[\"']([^\"']*)/i)||[])[1]||""; const body=(s.match(/<body[^>]*>([\s\S]*?)<\/body>/i)||[])[1]||""; const text=body.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#39;/g,"'").replace(/\s+/g," ").trim(); return `## ${title.replace(/<[^>]+>/g,"")}\n\n${desc}\n\n${url}\n\n${text}`; })];
fs.writeFileSync(path.join(root, "llms-full.txt"), full.join("\n\n") + "\n");
console.log(`Generated sitemap, robots.txt, llms.txt and llms-full.txt for ${urls.length} static pages.`);
