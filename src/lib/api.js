// Thin client for the server API (/api/*). Errors carry Arabic messages from the server.
let onUnauthorized = () => {};
export const setOnUnauthorized = (fn) => { onUnauthorized = fn; };

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`api/${path}`, {
      method,
      credentials: 'same-origin',
      headers: { 'X-IPC': '1', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const e = new Error('لا يوجد اتصال بالخادم — ستُحفظ التغييرات تلقائياً عند عودة الاتصال');
    e.offline = true; throw e;
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    const e = new Error(data?.error || (res.status === 413 ? 'حجم البيانات كبير جداً' : 'تعذر الاتصال بالخادم'));
    e.status = res.status;
    if (res.status === 401 && path !== 'login') onUnauthorized();
    throw e;
  }
  return data;
}

// Detect the server: returns the /api/session payload, or null when the app
// runs as a stand-alone file (offline / local mode).
export async function detectServer() {
  if (location.protocol === 'file:') return null;
  try {
    const res = await fetch('api/session', { credentials: 'same-origin', headers: { 'X-IPC': '1' } });
    if (!(res.headers.get('content-type') || '').includes('json')) return null;
    const d = await res.json();
    if (!res.ok) return { mode: 'server', error: d?.error || 'تعذر تشغيل الخادم' };
    return d?.mode === 'server' ? d : null;
  } catch { return null; }
}
