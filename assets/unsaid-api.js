/* Same-origin Cloudflare Worker client. Authentication is held in HttpOnly cookies. */
(() => {
  async function request(path, options = {}) {
    const response = await fetch(path, { credentials: "same-origin", ...options,
      headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { const error = new Error(data.error || "Request failed"); error.status = response.status; throw error; }
    return data;
  }
  const api = {
    request,
    currentUser: async () => { try { return (await request("/api/auth/me")).user || null; } catch { return null; } },
    logout: () => request("/api/auth/logout", { method: "POST", body: "{}" }),
  };
  window.UnsaidAPI = api;
})();
