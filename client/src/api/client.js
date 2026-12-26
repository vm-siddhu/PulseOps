export async function api(path, options = {}) {
  const token = localStorage.getItem("token");
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path.startsWith("/api") ? path : `/api${path}`, { ...options, headers });
  let body = {};
  try {
    body = await response.json();
  } catch {
    body = {};
  }
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("pulseops:unauthorized"));
      const isAuth = /\/api\/auth\/(login|register)\/?$/.test(path);
      if (!isAuth && window.location.pathname !== "/login") window.location.assign("/login");
    }
    throw new Error(body.message || "The request could not be completed");
  }
  return body;
}

export const payload = (body) => body?.data ?? body;
