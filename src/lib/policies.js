// Policies & procedures: shared helpers for the staff pages and the public QR page.
import { api } from './api.js';

export const PART_BYTES = 2_300_000; // raw bytes per upload part (base64 ≈ 3.1 MB, under Vercel's 4.5 MB body limit)
export const MAX_FILE_BYTES = 12 * PART_BYTES; // ≈ 27 MB
export const ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';

export const POLICY_CATEGORIES = [
  'نظافة الأيدي', 'الاحتياطات القياسية والعزل', 'معدات الوقاية الشخصية', 'التنظيف والتطهير البيئي',
  'التعقيم وإعادة معالجة الأجهزة', 'النفايات الطبية', 'صحة الموظفين والتطعيمات', 'الترصد والتفشي',
  'حزم الرعاية', 'المختبر', 'الخدمات المساندة', 'إدارية',
];

const DAY = 86400000;
/** Review status from the review date: overdue, due within 60 days, or fine. */
export function reviewState(p) {
  if (!p.reviewDate) return null;
  const d = (new Date(p.reviewDate) - new Date(new Date().toDateString())) / DAY;
  if (Number.isNaN(d)) return null;
  return d < 0 ? 'overdue' : d <= 60 ? 'soon' : 'ok';
}

export const fmtSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const isImage = (mime) => /^image\//.test(mime || '');

export function policyText(p, departments = []) {
  const dn = (p.departments || []).map((id) => departments.find((d) => d.id === id)?.name || '').join(' ');
  return `${p.code} ${p.title} ${p.category} ${p.owner} ${p.summary} ${dn}`.toLowerCase();
}

const blobToBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).slice(String(r.result).indexOf(',') + 1));
  r.onerror = () => rej(r.error);
  r.readAsDataURL(blob);
});

/** Upload a file in parts. onProgress(0..1). Returns the file descriptor kept with the policy. */
export async function uploadPolicyFile(id, file, onProgress) {
  const parts = Math.max(1, Math.ceil(file.size / PART_BYTES));
  for (let i = 0; i < parts; i++) {
    const data = await blobToBase64(file.slice(i * PART_BYTES, (i + 1) * PART_BYTES));
    await api(`policies/${encodeURIComponent(id)}/file/${i}`, { method: 'PUT', body: { data } });
    onProgress?.((i + 1) / parts);
  }
  return { name: file.name, mime: file.type || 'application/pdf', size: file.size, parts, uploadedAt: new Date().toISOString() };
}

/** Download a policy's file from the server (staff session, or the public link key). */
export async function downloadPolicyFile(p, { key, onProgress } = {}) {
  const f = p.file;
  const chunks = [];
  for (let i = 0; i < f.parts; i++) {
    const base = key ? `api/public/policies/${encodeURIComponent(p.id)}/file/${i}?k=${encodeURIComponent(key)}&` : `api/policies/${encodeURIComponent(p.id)}/file/${i}?`;
    let res;
    try { res = await fetch(`${base}v=${encodeURIComponent(f.uploadedAt || '')}`, { credentials: 'same-origin' }); }
    catch { throw new Error('لا يوجد اتصال بالخادم'); }
    if (!res.ok) { let m = ''; try { m = (await res.json()).error; } catch { /* binary */ } throw new Error(m || 'تعذر تحميل الملف'); }
    chunks.push(await res.arrayBuffer());
    onProgress?.((i + 1) / f.parts);
  }
  return new Blob(chunks, { type: f.mime || 'application/pdf' });
}

export const publicLink = (token, dep) => `${location.origin}${location.pathname}#/p/${token}${dep ? `?d=${encodeURIComponent(dep)}` : ''}`;
