// Server API for the IPC rounds app (Vercel Function + Neon Postgres).
// Every /api/* request is rewritten here by vercel.json (?route=<rest of path>).
//
// Environment:
//   DATABASE_URL            Neon connection string (required)
//   ADMIN_INITIAL_PASSWORD  password of the first "admin" account, created
//                           only while the users table is empty (required on first run)
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { neon } from '@neondatabase/serverless';
import { buildDefaultTemplates, DEFAULT_DEPARTMENTS, DEFAULT_SETTINGS } from '../src/data/checklists.js';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'ipc_sid';
const KV_KEYS = ['templates', 'departments', 'settings'];
const MAX_FAILED = 8;
const LOCK_MINUTES = 15;

let sqlClient;
const db = () => {
  if (!process.env.DATABASE_URL) throw new HttpError(500, 'DATABASE_URL غير مضبوط على الخادم');
  return (sqlClient ||= neon(process.env.DATABASE_URL));
};
const q = (text, params = []) => db().query(text, params);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// ── schema + first-run seed (once per cold start) ──
let ready;
const ensure = () => (ready ||= init().catch((e) => { ready = null; throw e; }));
async function init() {
  const sql = db();
  await sql.transaction([
    sql.query(`create table if not exists users (id text primary key, username text not null unique, name text not null, role text not null default 'auditor', active boolean not null default true, salt text not null, hash text not null, must_change boolean not null default false, failed int not null default 0, locked_until timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now())`),
    sql.query(`create table if not exists sessions (token_hash text primary key, user_id text not null references users(id) on delete cascade, expires_at timestamptz not null, created_at timestamptz not null default now())`),
    sql.query(`create table if not exists kv (key text primary key, value jsonb not null, updated_at timestamptz not null default now(), updated_by text)`),
    sql.query(`create table if not exists rounds (id text primary key, data jsonb not null, auditor_id text, status text not null default 'draft', date text, updated_at timestamptz not null default now(), created_at timestamptz not null default now())`),
    sql.query(`create table if not exists photos (id text primary key, round_id text, mime text not null, data text not null, created_by text, created_at timestamptz not null default now())`),
    sql.query(`create index if not exists rounds_updated on rounds(updated_at desc)`),
    sql.query(`create index if not exists photos_round on photos(round_id)`),
    sql.query(`create table if not exists policies (id text primary key, data jsonb not null, created_by text, updated_at timestamptz not null default now(), created_at timestamptz not null default now())`),
    sql.query(`create table if not exists policy_files (policy_id text not null, seq int not null, data text not null, primary key (policy_id, seq))`),
    sql.query(`insert into kv(key, value) values ('templates', $1), ('departments', $2), ('settings', $3) on conflict (key) do nothing`,
      [JSON.stringify(buildDefaultTemplates()), JSON.stringify(DEFAULT_DEPARTMENTS), JSON.stringify(DEFAULT_SETTINGS)]),
  ]);
  const [{ n }] = await q('select count(*)::int as n from users');
  if (n === 0) {
    const pw = process.env.ADMIN_INITIAL_PASSWORD;
    if (!pw) throw new HttpError(500, 'ADMIN_INITIAL_PASSWORD غير مضبوط على الخادم');
    const { salt, hash } = await makeHash(pw);
    await q(`insert into users(id, username, name, role, salt, hash, must_change) values ($1, 'admin', 'مدير النظام', 'admin', $2, $3, true) on conflict do nothing`,
      [newId('u'), salt, hash]);
  }
}

// ── helpers ──
const newId = (p) => `${p}_${crypto.randomBytes(9).toString('base64url')}`;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
async function makeHash(password, salt = crypto.randomBytes(16).toString('hex')) {
  const buf = await scrypt(String(password), salt, 32, { N: 16384, r: 8, p: 1 });
  return { salt, hash: `s1$${buf.toString('hex')}` };
}
async function verify(password, salt, hash) {
  const { hash: h } = await makeHash(password, salt);
  const a = Buffer.from(h); const b = Buffer.from(hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const pubUser = (u, full = true) => full
  ? { id: u.id, username: u.username, name: u.name, role: u.role, active: u.active, mustChange: u.must_change, createdAt: u.created_at }
  : { id: u.id, name: u.name, role: u.role, active: u.active };

function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
const secure = (req) => (req.headers['x-forwarded-proto'] || 'https') === 'https' ? '; Secure' : '';
const setCookie = (req, res, token, maxAge) => res.setHeader('Set-Cookie',
  `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${secure(req)}${maxAge != null ? `; Max-Age=${maxAge}` : ''}`);

async function readBody(req) {
  if (req.body !== undefined && typeof req.body !== 'string' && !Buffer.isBuffer(req.body)) return req.body || {};
  let raw = typeof req.body === 'string' || Buffer.isBuffer(req.body) ? String(req.body) : '';
  if (!raw) { for await (const c of req) raw += c; }
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new HttpError(400, 'طلب غير صالح'); }
}

async function currentUser(req) {
  const t = cookies(req)[COOKIE];
  if (!t) return null;
  const rows = await q(`select u.* from sessions s join users u on u.id = s.user_id
    where s.token_hash = $1 and s.expires_at > now() and u.active`, [sha(t)]);
  return rows[0] || null;
}

const nowISO = () => new Date().toISOString();

// ── policies: files are stored in ~2.3 MB parts so every request and response stays under Vercel's 4.5 MB limit ──
const MAX_PARTS = 12; // ≈ 27 MB per file
const newToken = () => crypto.randomBytes(18).toString('base64url');
const safeEq = (x, y) => { const a1 = Buffer.from(String(x)); const b1 = Buffer.from(String(y)); return a1.length === b1.length && crypto.timingSafeEqual(a1, b1); };
// Each QR code is its own entry with its own link token, showing only its policies:
//   mode 'pick' — the chosen policies · 'dept' — one department's (+ general ones) · 'all' — every policy
async function qrList() {
  const [row] = await q(`select value from kv where key = 'policy_qrs'`);
  if (Array.isArray(row?.value)) return row.value;
  // first use: keep the earlier single "all policies" link working
  const [old] = await q(`select value from kv where key = 'policy_share'`);
  const list = old?.value?.token ? [{ id: newId('qr'), token: old.value.token, name: 'جميع السياسات', mode: 'all', enabled: old.value.enabled !== false, createdAt: nowISO() }] : [];
  await q(`insert into kv(key, value) values ('policy_qrs', $1) on conflict (key) do nothing`, [JSON.stringify(list)]);
  const [again] = await q(`select value from kv where key = 'policy_qrs'`);
  return again.value;
}
const saveQrs = (list, by) => q(`insert into kv(key, value, updated_at, updated_by) values ('policy_qrs', $1, now(), $2)
  on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`, [JSON.stringify(list), by]);
function qrAllows(qr, p) {
  if (qr.mode === 'all') return true;
  const deps = p.departments || [];
  if (qr.mode === 'dept') return deps.includes(qr.dep) || (qr.includeGeneral !== false && !deps.length);
  return (qr.policyIds || []).includes(p.id);
}
// what the QR page may see: no account ids
const publicPolicy = (p) => ({ id: p.id, code: p.code, title: p.title, category: p.category, departments: p.departments, version: p.version,
  issueDate: p.issueDate, reviewDate: p.reviewDate, owner: p.owner, summary: p.summary, file: p.file, updatedAt: p.updatedAt });
async function sendPolicyChunk(res, id, seqRaw, cache) {
  const seq = Number(seqRaw);
  const [row] = Number.isInteger(seq) ? await q('select f.data, p.data->\'file\'->>\'mime\' as mime from policy_files f join policies p on p.id = f.policy_id where f.policy_id = $1 and f.seq = $2', [id, seq]) : [];
  if (!row) throw new HttpError(404, 'الملف غير موجود');
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Cache-Control', cache);
  res.end(Buffer.from(row.data, 'base64'));
  return undefined;
}
// Arabic keyboards type ٠-٩ / ۰-۹ and phones add a trailing space after predictive text:
// store and compare passwords in one canonical form so the same password always matches.
const normPw = (v) => String(v ?? '').replace(/[\u0660-\u0669]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, (d) => d.charCodeAt(0) - 0x6F0).trim();
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);

// ── handler ──
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const url = new URL(req.url, 'http://local');
    const route = (url.searchParams.get('route') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/^\/+|\/+$/g, '');
    const parts = route.split('/').filter(Boolean).map(decodeURIComponent);
    const method = req.method;

    // Custom header required on writes: browsers cannot send it cross-site without a CORS preflight (CSRF guard).
    if (method !== 'GET' && method !== 'HEAD' && req.headers['x-ipc'] !== '1') throw new HttpError(403, 'طلب مرفوض');

    await ensure();
    const r = await route_(req, res, method, parts, url);
    if (r !== undefined) json(res, 200, r);
  } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(e);
    json(res, status, { error: status >= 500 && !e.status ? 'خطأ في الخادم، حاول مرة أخرى' : e.message });
  }
}

function json(res, status, data) {
  if (res.headersSent) return;
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

async function route_(req, res, method, parts, url) {
  const [a, b] = parts;

  // ─ public ─
  if (a === 'session' && method === 'GET') {
    const me = await currentUser(req);
    const [s] = await q(`select value from kv where key = 'settings'`);
    return { mode: 'server', user: me ? pubUser(me) : null, settings: { ...DEFAULT_SETTINGS, ...(s?.value || {}) } };
  }

  if (a === 'login' && method === 'POST') {
    const body = await readBody(req);
    const username = str(body.username, 80).toLowerCase();
    const raw = String(body.password || '');
    const password = normPw(raw);
    const [u] = await q('select * from users where username = $1', [username]);
    if (u?.locked_until && new Date(u.locked_until) > new Date()) {
      const mins = Math.ceil((new Date(u.locked_until) - Date.now()) / 60000);
      throw new HttpError(429, `تم إيقاف الدخول مؤقتاً بسبب محاولات خاطئة متكررة. حاول بعد ${mins} دقيقة`);
    }
    const ok = u ? (await verify(password, u.salt, u.hash)) || (raw !== password && await verify(raw, u.salt, u.hash)) : (await makeHash(password), false);
    if (!ok || !u.active) {
      if (u && !ok) {
        await q(`update users set failed = case when failed + 1 >= $2 then 0 else failed + 1 end,
          locked_until = case when failed + 1 >= $2 then now() + ($3 || ' minutes')::interval else locked_until end where id = $1`,
          [u.id, MAX_FAILED, String(LOCK_MINUTES)]);
      }
      throw new HttpError(401, 'اسم المستخدم أو كلمة المرور غير صحيحة');
    }
    const token = crypto.randomBytes(32).toString('base64url');
    const days = body.remember ? 30 : 1;
    await q('update users set failed = 0, locked_until = null where id = $1', [u.id]);
    await q(`insert into sessions(token_hash, user_id, expires_at) values ($1, $2, now() + ($3 || ' days')::interval)`, [sha(token), u.id, String(days)]);
    q('delete from sessions where expires_at < now()').catch(() => {});
    setCookie(req, res, token, body.remember ? days * 86400 : null);
    return { user: pubUser(u) };
  }

  if (a === 'logout' && method === 'POST') {
    const t = cookies(req)[COOKIE];
    if (t) await q('delete from sessions where token_hash = $1', [sha(t)]);
    setCookie(req, res, '', 0);
    return { ok: true };
  }

  // ─ policies, read-only through the QR link (no account) ─
  if (a === 'public' && b === 'policies' && method === 'GET') {
    const k = String(url.searchParams.get('k') || '');
    const qr = (await qrList()).find((x) => safeEq(k, x.token));
    if (!qr || qr.enabled === false) throw new HttpError(404, 'رابط السياسات غير صالح أو تم إيقافه. اطلب الباركود الجديد من مكافحة العدوى');
    const [, , id, what, seq] = parts;
    if (id && what === 'file') {
      const [row] = await q('select data from policies where id = $1', [id]);
      if (!row || !qrAllows(qr, row.data)) throw new HttpError(404, 'الملف غير موجود');
      return sendPolicyChunk(res, id, seq, 'public, max-age=86400');
    }
    if (id) throw new HttpError(404, 'غير موجود');
    const [all, kv] = await Promise.all([q('select data from policies order by updated_at desc'), q(`select key, value from kv where key in ('settings', 'departments')`)]);
    const pols = all.filter((x) => qrAllows(qr, x.data));
    const kvm = Object.fromEntries(kv.map((x) => [x.key, x.value]));
    const s = { ...DEFAULT_SETTINGS, ...(kvm.settings || {}) };
    return {
      qr: { name: qr.name, mode: qr.mode, dep: qr.dep || '' },
      settings: { hospitalAr: s.hospitalAr, hospitalEn: s.hospitalEn, deptAr: s.deptAr, clusterAr: s.clusterAr },
      departments: (kvm.departments || []).map((d) => ({ id: d.id, name: d.name })),
      policies: pols.map((x) => publicPolicy(x.data)),
    };
  }

  // ─ everything below needs a session ─
  const me = await currentUser(req);
  if (!me) throw new HttpError(401, 'انتهت الجلسة، يرجى تسجيل الدخول');
  const admin = me.role === 'admin';
  const needAdmin = () => { if (!admin) throw new HttpError(403, 'هذا الإجراء متاح لمدير النظام فقط'); };
  if (me.must_change && method !== 'GET' && !(a === 'me' && b === 'password')) throw new HttpError(403, 'يجب تغيير كلمة المرور أولاً');

  if (a === 'data' && method === 'GET') {
    const since = url.searchParams.get('since');
    const sinceOk = since && !Number.isNaN(Date.parse(since)) ? since : null;
    const sql = db();
    const [[{ t }], kv, rounds, ids, users, pols, polIds] = await sql.transaction([
      sql.query('select now() as t'),
      sql.query(`select key, value from kv where key = any($2) and ($1::timestamptz is null or updated_at > $1::timestamptz - interval '30 seconds')`, [sinceOk, KV_KEYS]),
      sql.query(`select data from rounds where $1::timestamptz is null or updated_at > $1::timestamptz - interval '30 seconds' order by updated_at desc`, [sinceOk]),
      sql.query('select id from rounds'),
      sql.query('select * from users order by created_at'),
      sql.query(`select data from policies where $1::timestamptz is null or updated_at > $1::timestamptz - interval '30 seconds'`, [sinceOk]),
      sql.query('select id from policies'),
    ], { readOnly: true });
    const out = { serverTime: new Date(t).toISOString(), me: pubUser(me), rounds: rounds.map((x) => x.data), ids: ids.map((x) => x.id), users: users.map((u) => pubUser(u, admin)),
      policies: pols.map((x) => x.data), policyIds: polIds.map((x) => x.id) };
    for (const { key, value } of kv) out[key] = value;
    return out;
  }

  if (a === 'kv' && KV_KEYS.includes(b) && method === 'PUT') {
    needAdmin();
    const { value } = await readBody(req);
    if (b === 'settings' ? !value || typeof value !== 'object' || Array.isArray(value) : !Array.isArray(value)) throw new HttpError(400, 'بيانات غير صالحة');
    await q(`insert into kv(key, value, updated_at, updated_by) values ($1, $2, now(), $3)
      on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`, [b, JSON.stringify(value), me.id]);
    return { ok: true };
  }

  if (a === 'rounds' && b) {
    const [ex] = await q('select auditor_id, status from rounds where id = $1', [b]);
    if (method === 'PUT') {
      const { round } = await readBody(req);
      if (!round || typeof round !== 'object' || !round.template) throw new HttpError(400, 'بيانات الجولة غير صالحة');
      if (ex && ex.auditor_id !== me.id && !admin) throw new HttpError(403, 'لا تملك صلاحية تعديل هذه الجولة');
      const r = await putRound(round, b, ex ? { auditorId: ex.auditor_id } : { auditorId: me.id, auditorName: me.name });
      return { round: r };
    }
    if (method === 'DELETE') {
      if (!ex) return { ok: true };
      if (!admin && !(ex.auditor_id === me.id && ex.status === 'draft')) throw new HttpError(403, 'حذف الجولات المكتملة متاح لمدير النظام فقط');
      await db().transaction([
        db().query('delete from rounds where id = $1', [b]),
        db().query('delete from photos where round_id = $1', [b]),
      ]);
      return { ok: true };
    }
  }

  if (a === 'import' && method === 'POST') {
    needAdmin();
    const { rounds = [], replace } = await readBody(req);
    if (replace) await db().transaction([db().query('delete from rounds'), db().query('delete from photos where round_id is not null and round_id not in (select id from rounds)')]);
    let n = 0;
    for (const r of rounds) { if (r?.id && r.template) { await putRound(r, String(r.id), {}); n++; } }
    return { imported: n };
  }

  if (a === 'policy-qrs') {
    needAdmin();
    const list = await qrList();
    if (method === 'GET' && !b) return { qrs: list };
    const cur = list.find((x) => x.id === b);
    if (method === 'PUT' && b) {
      const { qr: d = {}, rotate } = await readBody(req);
      const mode = ['pick', 'dept', 'all'].includes(d.mode) ? d.mode : 'pick';
      const name = str(d.name, 120);
      if (!name) throw new HttpError(400, 'أدخل اسماً للباركود');
      const policyIds = Array.isArray(d.policyIds) ? [...new Set(d.policyIds.map((x) => str(x, 60)).filter(Boolean))].slice(0, 500) : [];
      if (mode === 'pick' && !policyIds.length) throw new HttpError(400, 'اختر سياسة واحدة على الأقل');
      if (mode === 'dept' && !str(d.dep, 40)) throw new HttpError(400, 'اختر القسم');
      const next = {
        id: b, token: !cur || rotate ? newToken() : cur.token, name, mode,
        dep: mode === 'dept' ? str(d.dep, 40) : '', includeGeneral: d.includeGeneral !== false,
        policyIds: mode === 'pick' ? policyIds : [], enabled: d.enabled === undefined ? cur?.enabled !== false : !!d.enabled,
        createdAt: cur?.createdAt || nowISO(), updatedAt: nowISO(),
      };
      await saveQrs(cur ? list.map((x) => (x.id === b ? next : x)) : [...list, next], me.id);
      return { qr: next };
    }
    if (method === 'DELETE' && b) { await saveQrs(list.filter((x) => x.id !== b), me.id); return { ok: true }; }
  }

  if (a === 'policies' && b) {
    const [ex] = await q('select created_by, data from policies where id = $1', [b]);
    const mayEdit = !ex || admin || ex.created_by === me.id;
    const [, , what, seqRaw] = parts;
    if (what === 'file') {
      if (method === 'GET') return sendPolicyChunk(res, b, seqRaw, 'private, max-age=86400');
      if (method === 'PUT') {
        if (!ex) throw new HttpError(404, 'احفظ بيانات السياسة أولاً');
        if (!mayEdit) throw new HttpError(403, 'لا تملك صلاحية تعديل هذه السياسة');
        const seq = Number(seqRaw);
        if (!Number.isInteger(seq) || seq < 0 || seq >= MAX_PARTS) throw new HttpError(400, 'الملف كبير جداً');
        const { data } = await readBody(req);
        if (typeof data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(data) || data.length > 3_200_000) throw new HttpError(400, 'جزء الملف غير صالح');
        await q(`insert into policy_files(policy_id, seq, data) values ($1, $2, $3) on conflict (policy_id, seq) do update set data = excluded.data`, [b, seq, data]);
        return { ok: true };
      }
    }
    if (method === 'PUT' && !what) {
      if (!mayEdit) throw new HttpError(403, 'لا تملك صلاحية تعديل هذه السياسة');
      const { policy } = await readBody(req);
      if (!policy || typeof policy !== 'object' || !str(policy.title)) throw new HttpError(400, 'أدخل عنوان السياسة');
      let file = null;
      if (policy.file && typeof policy.file === 'object') {
        const parts_ = Number(policy.file.parts);
        if (!Number.isInteger(parts_) || parts_ < 1 || parts_ > MAX_PARTS) throw new HttpError(400, 'ملف غير صالح');
        const [{ n }] = await q('select count(*)::int as n from policy_files where policy_id = $1 and seq < $2', [b, parts_]);
        if (n !== parts_) throw new HttpError(409, 'لم يكتمل رفع الملف، حاول مرة أخرى');
        file = { name: str(policy.file.name, 160), mime: str(policy.file.mime, 80) || 'application/pdf', size: Number(policy.file.size) || 0, parts: parts_, uploadedAt: str(policy.file.uploadedAt, 40) || nowISO() };
      }
      const prev = ex?.data || {};
      const p = {
        id: b,
        code: str(policy.code, 40), title: str(policy.title, 200), category: str(policy.category, 80),
        departments: Array.isArray(policy.departments) ? policy.departments.slice(0, 200).map((x) => str(x, 40)).filter(Boolean) : [],
        version: str(policy.version, 20), issueDate: str(policy.issueDate, 10), reviewDate: str(policy.reviewDate, 10),
        owner: str(policy.owner, 120), summary: str(policy.summary, 20000), file,
        createdBy: prev.createdBy || me.id, createdByName: prev.createdByName || me.name, createdAt: prev.createdAt || nowISO(),
        updatedAt: nowISO(), updatedByName: me.name,
      };
      await db().transaction([
        db().query(`insert into policies(id, data, created_by, updated_at) values ($1, $2, $3, now())
          on conflict (id) do update set data = excluded.data, updated_at = now()`, [b, JSON.stringify(p), ex?.created_by || me.id]),
        db().query('delete from policy_files where policy_id = $1 and seq >= $2', [b, file ? file.parts : 0]),
      ]);
      return { policy: p };
    }
    if (method === 'DELETE' && !what) {
      if (!ex) return { ok: true };
      if (!mayEdit) throw new HttpError(403, 'حذف السياسة متاح لمن أضافها أو لمدير النظام');
      await db().transaction([db().query('delete from policies where id = $1', [b]), db().query('delete from policy_files where policy_id = $1', [b])]);
      return { ok: true };
    }
  }

  if (a === 'photos') {
    if (method === 'POST' && !b) {
      const { roundId, data } = await readBody(req);
      const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(data || ''));
      if (!m) throw new HttpError(400, 'صيغة الصورة غير مدعومة');
      if (m[2].length > 4_000_000) throw new HttpError(413, 'حجم الصورة كبير جداً');
      const id = newId('p');
      await q('insert into photos(id, round_id, mime, data, created_by) values ($1, $2, $3, $4, $5)', [id, str(roundId, 80) || null, m[1], m[2], me.id]);
      return { id, url: `/api/photos/${id}` };
    }
    if (method === 'GET' && b) {
      const [p] = await q('select mime, data from photos where id = $1', [b]);
      if (!p) throw new HttpError(404, 'الصورة غير موجودة');
      res.statusCode = 200;
      res.setHeader('Content-Type', p.mime);
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      res.end(Buffer.from(p.data, 'base64'));
      return undefined;
    }
  }

  if (a === 'me' && b === 'password' && method === 'PUT') {
    const { current, password, name } = await readBody(req);
    if (!me.must_change && !(await verify(normPw(current), me.salt, me.hash)) && !(await verify(String(current || ''), me.salt, me.hash))) throw new HttpError(400, 'كلمة المرور الحالية غير صحيحة');
    if (normPw(password).length < 6) throw new HttpError(400, 'كلمة المرور يجب ألا تقل عن 6 أحرف');
    const { salt, hash } = await makeHash(normPw(password));
    const nm = str(name, 120) || me.name;
    const [u] = await q('update users set salt = $2, hash = $3, must_change = false, name = $4, updated_at = now() where id = $1 returning *', [me.id, salt, hash, nm]);
    await q('delete from sessions where user_id = $1 and token_hash <> $2', [me.id, sha(cookies(req)[COOKIE])]);
    return { user: pubUser(u) };
  }

  if (a === 'users') {
    needAdmin();
    const all = await q('select * from users');
    const activeAdmins = all.filter((u) => u.role === 'admin' && u.active).length;
    if (method === 'POST' && !b) {
      const d = await readBody(req);
      const username = str(d.username, 80).toLowerCase();
      if (!/^[a-z0-9._@-]{2,80}$/.test(username)) throw new HttpError(400, 'اسم المستخدم يجب أن يكون بأحرف إنجليزية وأرقام فقط');
      if (all.some((u) => u.username === username)) throw new HttpError(409, 'اسم المستخدم مستخدم مسبقاً');
      if (!str(d.name) || normPw(d.password).length < 6) throw new HttpError(400, 'أكمل الاسم وكلمة مرور لا تقل عن 6 أحرف');
      const { salt, hash } = await makeHash(normPw(d.password));
      const [u] = await q(`insert into users(id, username, name, role, salt, hash, must_change) values ($1, $2, $3, $4, $5, $6, $7) returning *`,
        [newId('u'), username, str(d.name, 120), d.role === 'admin' ? 'admin' : 'auditor', salt, hash, d.mustChange !== false]);
      return { user: pubUser(u) };
    }
    const target = all.find((u) => u.id === b);
    if (b && !target) throw new HttpError(404, 'المستخدم غير موجود');
    const lastAdmin = target && target.role === 'admin' && target.active && activeAdmins <= 1;
    if (method === 'PATCH' && b) {
      const d = await readBody(req);
      const role = d.role === undefined ? target.role : d.role === 'admin' ? 'admin' : 'auditor';
      const active = d.active === undefined ? target.active : !!d.active;
      if (lastAdmin && (role !== 'admin' || !active)) throw new HttpError(400, 'يجب بقاء مدير واحد على الأقل');
      if (target.id === me.id && !active) throw new HttpError(400, 'لا يمكن إيقاف حسابك');
      let salt = target.salt; let hash = target.hash; let must = d.mustChange === undefined ? target.must_change : !!d.mustChange;
      if (d.password) {
        if (normPw(d.password).length < 6) throw new HttpError(400, 'كلمة المرور يجب ألا تقل عن 6 أحرف');
        ({ salt, hash } = await makeHash(normPw(d.password)));
      } else if (d.mustChange !== undefined && !d.password) must = target.must_change;
      const [u] = await q(`update users set name = $2, role = $3, active = $4, salt = $5, hash = $6, must_change = $7, failed = 0, locked_until = null, updated_at = now() where id = $1 returning *`,
        [b, str(d.name, 120) || target.name, role, active, salt, hash, must]);
      if (!active || d.password) await q('delete from sessions where user_id = $1 and user_id <> $2', [b, me.id]);
      return { user: pubUser(u) };
    }
    if (method === 'DELETE' && b) {
      if (target.id === me.id) throw new HttpError(400, 'لا يمكن حذف حسابك');
      if (lastAdmin) throw new HttpError(400, 'يجب بقاء مدير واحد على الأقل');
      await q('delete from users where id = $1', [b]);
      return { ok: true };
    }
  }

  throw new HttpError(404, 'المسار غير موجود');
}

async function putRound(round, id, force) {
  const r = { ...round, ...force, id, updatedAt: nowISO() };
  const body = JSON.stringify(r);
  if (body.length > 4_000_000) throw new HttpError(413, 'حجم الجولة كبير جداً');
  await q(`insert into rounds(id, data, auditor_id, status, date, updated_at) values ($1, $2, $3, $4, $5, now())
    on conflict (id) do update set data = excluded.data, auditor_id = excluded.auditor_id, status = excluded.status, date = excluded.date, updated_at = now()`,
    [id, body, r.auditorId || null, r.status === 'completed' ? 'completed' : 'draft', str(r.date, 20) || null]);
  return r;
}
