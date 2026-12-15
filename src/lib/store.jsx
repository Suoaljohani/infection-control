import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createStore, get, set, del, entries, setMany, clear } from 'idb-keyval';
import { buildDefaultTemplates, DEFAULT_DEPARTMENTS, DEFAULT_SETTINGS } from '../data/checklists.js';
import { hashPassword, makeSalt } from './hash.js';
import { newId } from './utils.js';
import { api, detectServer, setOnUnauthorized } from './api.js';
import { uploadPolicyFile, downloadPolicyFile } from './policies.js';

export { DEFAULT_SETTINGS };

// Two modes:
//  • server — hosted with the /api backend (Vercel + Neon): data is shared by
//    every device, accounts and sessions live on the server. Unsent round saves
//    wait in an IndexedDB outbox, so work survives a dropped connection.
//  • local  — the stand-alone index.html (no server): everything is kept in
//    this browser's IndexedDB, as before.
const metaDB = createStore('hadithah-ipc', 'meta');
const roundDB = createStore('hadithah-ipc-rounds', 'rounds');
const outboxDB = createStore('hadithah-ipc-outbox', 'rounds');
const fileDB = createStore('hadithah-ipc-files', 'files'); // local mode: policy files

const SESSION_KEY = 'hadithah-ipc-session';
const SYNC_MS = 45000;
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

// Background failures are reported through a window event that App turns into a toast.
const notify = (msg) => dispatchEvent(new CustomEvent('ipc-error', { detail: msg }));
const byUpdated = (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '');

function makeUser({ name, username, password, role = 'auditor', mustChange = false }) {
  const salt = makeSalt();
  return { id: newId('u'), name, username: username.trim().toLowerCase(), role, active: true, salt, hash: hashPassword(password, salt), mustChange, createdAt: new Date().toISOString() };
}

export function StoreProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState(null); // 'server' | 'local'
  const [bootError, setBootError] = useState(null);
  const [templates, setTemplatesState] = useState([]);
  const [departments, setDepartmentsState] = useState([]);
  const [users, setUsersState] = useState([]);
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [rounds, setRoundsState] = useState([]);
  const [policies, setPoliciesState] = useState([]);
  const [online, setOnline] = useState(true);
  const [userId, setUserId] = useState(() => localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY));
  const [me, setMe] = useState(null);
  const remote = mode === 'server';

  const ref = useRef({});
  Object.assign(ref.current, { templates, departments, settings, users, rounds, policies });

  // ── server write queue: one request at a time per key, newest value wins ──
  const queues = useRef(new Map());
  const write = useCallback((key, fn) => {
    const e = queues.current.get(key) || { ver: 0, busy: 0, chain: Promise.resolve() };
    queues.current.set(key, e);
    const my = ++e.ver; e.busy++;
    e.chain = e.chain.catch(() => {}).then(() => (e.ver === my ? fn() : undefined)).finally(() => { e.busy--; });
    return e.chain;
  }, []);
  const busy = (key) => (queues.current.get(key)?.busy || 0) > 0;
  const outboxIds = useRef(new Set());
  const settingsTimer = useRef();

  // ── server sync ──
  const since = useRef(null);
  const pull = useCallback(async () => {
    const d = await api(`data${since.current ? `?since=${encodeURIComponent(since.current)}` : ''}`);
    since.current = d.serverTime;
    setOnline(true);
    if (d.templates && !busy('kv:templates')) setTemplatesState(d.templates);
    if (d.departments && !busy('kv:departments')) setDepartmentsState(d.departments);
    if (d.settings && !busy('kv:settings') && !settingsTimer.current) setSettingsState({ ...DEFAULT_SETTINGS, ...d.settings });
    setUsersState(d.users);
    if (d.me) setMe(d.me);
    const local = (id) => outboxIds.current.has(id) || busy(`r:${id}`);
    setRoundsState((prev) => {
      const map = new Map(prev.map((r) => [r.id, r]));
      const keep = new Set(d.ids);
      for (const id of map.keys()) if (!keep.has(id) && !local(id)) map.delete(id);
      for (const r of d.rounds) if (!local(r.id)) map.set(r.id, r);
      return [...map.values()].sort(byUpdated);
    });
    if (d.policies) {
      setPoliciesState((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        const keep = new Set(d.policyIds || []);
        for (const id of map.keys()) if (!keep.has(id) && !busy(`p:${id}`)) map.delete(id);
        for (const p of d.policies) if (!busy(`p:${p.id}`)) map.set(p.id, p);
        return [...map.values()].sort(byUpdated);
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pushRound = useCallback((r) => write(`r:${r.id}`, async () => {
    try {
      await api(`rounds/${encodeURIComponent(r.id)}`, { method: 'PUT', body: { round: r } });
    } catch (e) {
      if (e.offline || e.status >= 500 || e.status === 401) { setOnline(!e.offline); throw e; }
      // rejected for good (permissions / invalid): drop it from the outbox
      notify(e.message);
    }
    const cur = await get(r.id, outboxDB);
    if (cur && cur.updatedAt === r.updatedAt) { await del(r.id, outboxDB); outboxIds.current.delete(r.id); }
  }), [write]);

  const flushOutbox = useCallback(async () => {
    const pending = (await entries(outboxDB)).map(([, v]) => v);
    for (const r of pending) { outboxIds.current.add(r.id); await pushRound(r).catch(() => {}); }
  }, [pushRound]);

  const resetRemote = useCallback(() => {
    setMe(null); since.current = null;
    setRoundsState([]); setUsersState([]); setPoliciesState([]);
  }, []);

  // ── boot ──
  useEffect(() => {
    (async () => {
      const srv = await detectServer();
      if (srv) {
        setMode('server');
        setOnUnauthorized(() => setMe(null));
        if (srv.error) { setBootError(srv.error); setReady(true); return; }
        setSettingsState({ ...DEFAULT_SETTINGS, ...(srv.settings || {}) });
        const out = (await entries(outboxDB)).map(([, v]) => v);
        out.forEach((r) => outboxIds.current.add(r.id));
        setRoundsState(out.sort(byUpdated));
        if (srv.user) {
          setMe(srv.user);
          try { await pull(); } catch { setOnline(false); }
          flushOutbox();
        }
        setReady(true);
        return;
      }
      setMode('local');
      let [t, d, u, s, pol] = await Promise.all([get('templates', metaDB), get('departments', metaDB), get('users', metaDB), get('settings', metaDB), get('policies', metaDB)]);
      if (!t) { t = buildDefaultTemplates(); await set('templates', t, metaDB); }
      if (!d) { d = DEFAULT_DEPARTMENTS; await set('departments', d, metaDB); }
      if (!u || !u.length) { u = [makeUser({ name: 'مدير النظام', username: 'admin', password: 'admin', role: 'admin', mustChange: true })]; await set('users', u, metaDB); }
      const r = (await entries(roundDB)).map(([, v]) => v);
      setTemplatesState(t); setDepartmentsState(d); setUsersState(u); setSettingsState({ ...DEFAULT_SETTINGS, ...(s || {}) });
      setRoundsState(r.sort(byUpdated));
      setPoliciesState((pol || []).sort(byUpdated));
      setReady(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // periodic refresh + retry of unsent saves while signed in
  useEffect(() => {
    if (!remote || !me) return undefined;
    const tick = () => { flushOutbox().then(pull).catch((e) => setOnline(!e.offline)); };
    const onVis = () => { if (document.visibilityState === 'visible') tick(); };
    const iv = setInterval(() => { if (document.visibilityState === 'visible') tick(); }, SYNC_MS);
    addEventListener('online', tick); addEventListener('focus', tick); document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(iv); removeEventListener('online', tick); removeEventListener('focus', tick); document.removeEventListener('visibilitychange', onVis); };
  }, [remote, !!me]); // eslint-disable-line react-hooks/exhaustive-deps

  const user = useMemo(() => (remote ? me : users.find((x) => x.id === userId && x.active) || null), [remote, me, users, userId]);
  const isAdmin = user?.role === 'admin';

  // ── checklists / departments / settings ──
  const putKv = useCallback((key) => write(`kv:${key}`, () => api(`kv/${key}`, { method: 'PUT', body: { value: ref.current[key] } })), [write]);
  const commitKv = useCallback(async (key, next, setState) => {
    ref.current[key] = next; setState(next);
    if (mode === 'server') await putKv(key).catch((e) => { notify(e.message); throw e; });
    else await set(key, next, metaDB);
  }, [mode, putKv]);

  const setTemplates = useCallback((next) => commitKv('templates', next, setTemplatesState), [commitKv]);
  const setDepartments = useCallback((next) => commitKv('departments', next, setDepartmentsState), [commitKv]);
  const saveTemplate = useCallback((tpl) => {
    const prev = ref.current.templates;
    const stamped = { ...tpl, updatedAt: new Date().toISOString() };
    const i = prev.findIndex((x) => x.id === tpl.id);
    return setTemplates(i >= 0 ? prev.map((x) => (x.id === tpl.id ? stamped : x)) : [...prev, { ...stamped, order: prev.length }]);
  }, [setTemplates]);
  const deleteTemplate = useCallback((id) => setTemplates(ref.current.templates.filter((x) => x.id !== id)), [setTemplates]);

  const saveSettings = useCallback(async (patch) => {
    const next = { ...ref.current.settings, ...patch };
    ref.current.settings = next; setSettingsState(next);
    if (mode !== 'server') { await set('settings', next, metaDB); return; }
    // typing in a settings field: send once the user pauses
    clearTimeout(settingsTimer.current);
    settingsTimer.current = setTimeout(() => { settingsTimer.current = null; putKv('settings').catch((e) => notify(e.message)); }, 700);
  }, [mode, putKv]);

  // ── rounds ──
  const saveRound = useCallback(async (round) => {
    const r = { ...round, updatedAt: new Date().toISOString() };
    setRoundsState((prev) => [r, ...prev.filter((x) => x.id !== r.id)]);
    if (mode !== 'server') { await set(r.id, r, roundDB); return r; }
    outboxIds.current.add(r.id);
    await set(r.id, r, outboxDB);
    pushRound(r).catch(() => {}); // retried from the outbox if it fails
    return r;
  }, [mode, pushRound]);

  const deleteRound = useCallback(async (id) => {
    if (mode === 'server') {
      await api(`rounds/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await del(id, outboxDB); outboxIds.current.delete(id);
    } else await del(id, roundDB);
    setRoundsState((prev) => prev.filter((x) => x.id !== id));
  }, [mode]);

  // Photos: uploaded to the server (a link is kept in the round); kept inline locally.
  const uploadPhoto = useCallback(async (roundId, dataUrl) => {
    if (mode !== 'server') return dataUrl;
    const { url } = await api('photos', { method: 'POST', body: { roundId, data: dataUrl } });
    return url;
  }, [mode]);

  // ── policies & procedures ──
  // Server: metadata row first, then the file in parts, then the metadata again pointing at the file.
  const savePolicy = useCallback(async (draft, file, onProgress) => {
    const id = draft.id || newId('pol');
    const base = { ...draft, id };
    const exists = ref.current.policies.some((x) => x.id === id);
    if (mode === 'server') {
      return write(`p:${id}`, async () => {
        const put = (policy) => api(`policies/${encodeURIComponent(id)}`, { method: 'PUT', body: { policy } }).then((x) => x.policy);
        let saved;
        if (file) {
          if (!exists) await put({ ...base, file: null });
          saved = await put({ ...base, file: await uploadPolicyFile(id, file, onProgress) });
        } else saved = await put(base);
        setPoliciesState((prev) => [saved, ...prev.filter((x) => x.id !== id)]);
        return saved;
      });
    }
    const now = new Date().toISOString();
    const prev = ref.current.policies.find((x) => x.id === id);
    let fileMeta = base.file || null;
    if (file) { await set(id, file, fileDB); fileMeta = { name: file.name, mime: file.type || 'application/pdf', size: file.size, parts: 1, uploadedAt: now }; onProgress?.(1); }
    else if (!fileMeta) await del(id, fileDB);
    const p = { ...base, file: fileMeta, createdBy: prev?.createdBy || user.id, createdByName: prev?.createdByName || user.name, createdAt: prev?.createdAt || now, updatedAt: now, updatedByName: user.name };
    const next = [p, ...ref.current.policies.filter((x) => x.id !== id)];
    ref.current.policies = next; setPoliciesState(next); await set('policies', next, metaDB);
    return p;
  }, [mode, write, user]);

  const deletePolicy = useCallback(async (id) => {
    if (mode === 'server') await api(`policies/${encodeURIComponent(id)}`, { method: 'DELETE' });
    else { await del(id, fileDB); await set('policies', ref.current.policies.filter((x) => x.id !== id), metaDB); }
    setPoliciesState((prev) => prev.filter((x) => x.id !== id));
  }, [mode]);

  const getPolicyFile = useCallback(async (p, onProgress) => {
    if (mode === 'server') return downloadPolicyFile(p, { onProgress });
    const b = await get(p.id, fileDB);
    if (!b) throw new Error('الملف غير موجود على هذا الجهاز');
    return b;
  }, [mode]);

  // ── auth ──
  const login = useCallback(async (username, password, remember) => {
    if (mode === 'server') {
      try {
        const res = await api('login', { method: 'POST', body: { username, password, remember } });
        since.current = null;
        setMe(res.user);
        await pull();
        flushOutbox();
        return true;
      } catch (e) { if (e.status === 401) return false; throw e; }
    }
    const u = ref.current.users.find((x) => x.username === username.trim().toLowerCase());
    if (!u || !u.active || u.hash !== hashPassword(password, u.salt)) return false;
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, u.id);
    setUserId(u.id);
    return true;
  }, [mode, pull, flushOutbox]);

  const logout = useCallback(async () => {
    if (mode === 'server') { try { await api('logout', { method: 'POST' }); } catch { /* ignore */ } resetRemote(); return; }
    localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); setUserId(null);
  }, [mode, resetRemote]);

  const setUsers = useCallback(async (next) => { setUsersState(next); await set('users', next, metaDB); }, []);
  const replaceUser = (u) => setUsersState((prev) => prev.map((x) => (x.id === u.id ? u : x)));

  const addUser = useCallback(async (data) => {
    if (mode === 'server') {
      const { user: u } = await api('users', { method: 'POST', body: data });
      setUsersState((prev) => [...prev, u]); return;
    }
    const list = ref.current.users;
    if (list.some((x) => x.username === data.username.trim().toLowerCase())) throw new Error('اسم المستخدم مستخدم مسبقاً');
    await setUsers([...list, makeUser(data)]);
  }, [mode, setUsers]);

  const updateUser = useCallback(async (id, patch) => {
    if (mode === 'server') {
      const { user: u } = await api(`users/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch });
      replaceUser(u); if (u.id === me?.id) setMe(u); return;
    }
    await setUsers(ref.current.users.map((x) => {
      if (x.id !== id) return x;
      const y = { ...x, ...patch };
      if (patch.password) { y.salt = makeSalt(); y.hash = hashPassword(patch.password, y.salt); delete y.password; }
      return y;
    }));
  }, [mode, me, setUsers]);

  const deleteUser = useCallback(async (id) => {
    if (mode === 'server') await api(`users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    else await setUsers(ref.current.users.filter((x) => x.id !== id));
    setUsersState((prev) => prev.filter((x) => x.id !== id));
  }, [mode, setUsers]);

  // The signed-in user changes their own name/password.
  const changeOwnPassword = useCallback(async ({ current, password, name, forced }) => {
    if (mode === 'server') {
      const { user: u } = await api('me/password', { method: 'PUT', body: { current, password, name } });
      setMe(u); replaceUser(u); return;
    }
    const u = ref.current.users.find((x) => x.id === user.id);
    if (!forced && (!u || u.hash !== hashPassword(current, u.salt))) throw new Error('كلمة المرور الحالية غير صحيحة');
    await updateUser(user.id, { name, password, mustChange: false });
  }, [mode, user, updateUser]);

  // ── backup ──
  const exportBackup = useCallback(() => ({
    app: 'hadithah-ipc-rounds', version: 1, exportedAt: new Date().toISOString(), mode,
    templates: ref.current.templates, departments: ref.current.departments, settings: ref.current.settings,
    users: mode === 'server' ? [] : ref.current.users, rounds: ref.current.rounds,
  }), [mode]);

  const importBackup = useCallback(async (data, { replace = false, onProgress } = {}) => {
    if (data?.app !== 'hadithah-ipc-rounds') throw new Error('الملف ليس نسخة احتياطية من هذا التطبيق');
    if (data.templates) await setTemplates(data.templates);
    if (data.departments) await setDepartments(data.departments);
    if (data.settings) await saveSettings(data.settings);
    if (mode === 'server') {
      // accounts are managed on the server and are not restored from a file
      if (!data.rounds) return;
      if (replace) await api('import', { method: 'POST', body: { replace: true, rounds: [] } });
      let batch = []; let size = 0; let done = 0;
      const send = async () => { if (batch.length) { await api('import', { method: 'POST', body: { rounds: batch } }); done += batch.length; onProgress?.(done, data.rounds.length); } batch = []; size = 0; };
      for (const r0 of data.rounds) {
        const r = { ...r0, answers: { ...(r0.answers || {}) } };
        for (const [k, a] of Object.entries(r.answers)) {
          if (a?.photos?.some((p) => p.startsWith('data:'))) {
            const photos = [];
            for (const p of a.photos) photos.push(p.startsWith('data:') ? await uploadPhoto(r.id, p) : p);
            r.answers[k] = { ...a, photos };
          }
        }
        const n = JSON.stringify(r).length;
        if (size + n > 2_500_000) await send();
        batch.push(r); size += n;
      }
      await send();
      since.current = null; setRoundsState([]); await pull();
      return;
    }
    if (data.users?.length) await setUsers(data.users);
    if (data.rounds) {
      if (replace) await clear(roundDB);
      await setMany(data.rounds.map((r) => [r.id, r]), roundDB);
      const all = (await entries(roundDB)).map(([, v]) => v);
      setRoundsState(all.sort(byUpdated));
    }
  }, [mode, setTemplates, setDepartments, saveSettings, setUsers, uploadPhoto, pull]);

  const resetTemplates = useCallback(() => setTemplates(buildDefaultTemplates()), [setTemplates]);

  const value = {
    ready, mode, bootError, online, user, isAdmin, templates, departments, users, settings, rounds, policies, savePolicy, deletePolicy, getPolicyFile,
    setTemplates, saveTemplate, deleteTemplate, setDepartments, saveSettings,
    saveRound, deleteRound, uploadPhoto, login, logout, addUser, updateUser, deleteUser, setUsers, changeOwnPassword,
    exportBackup, importBackup, resetTemplates,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ── tiny hash router ──
export function useRoute() {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/');
  useEffect(() => {
    const on = () => { setHash(location.hash.slice(1) || '/'); window.scrollTo({ top: 0 }); };
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on);
  }, []);
  return hash;
}
export const go = (path) => { location.hash = path; };
