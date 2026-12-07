import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createStore, get, set, del, entries, setMany, clear } from 'idb-keyval';
import { buildDefaultTemplates, DEFAULT_DEPARTMENTS } from '../data/checklists.js';
import { hashPassword, makeSalt } from './hash.js';
import { newId } from './utils.js';

// Two IndexedDB stores: small "meta" records and one record per round
// (rounds can hold photos, so they are written individually).
const metaDB = createStore('hadithah-ipc', 'meta');
const roundDB = createStore('hadithah-ipc-rounds', 'rounds');

export const DEFAULT_SETTINGS = {
  hospitalAr: 'مستشفى الحديثة العام',
  hospitalEn: 'Alhadithah General Hospital',
  clusterAr: 'تجمع الجوف الصحي',
  deptAr: 'إدارة مكافحة العدوى',
  thresholdGood: 90,
  thresholdWarn: 75,
  showEnglish: true,
  requireSignature: false,
};

const SESSION_KEY = 'hadithah-ipc-session';
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

function makeUser({ name, username, password, role = 'auditor', mustChange = false }) {
  const salt = makeSalt();
  return { id: newId('u'), name, username: username.trim().toLowerCase(), role, active: true, salt, hash: hashPassword(password, salt), mustChange, createdAt: new Date().toISOString() };
}

export function StoreProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [templates, setTemplatesState] = useState([]);
  const [departments, setDepartmentsState] = useState([]);
  const [users, setUsersState] = useState([]);
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [rounds, setRoundsState] = useState([]);
  const [userId, setUserId] = useState(() => localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY));
  const roundsRef = useRef(rounds); roundsRef.current = rounds;

  // ── boot ──
  useEffect(() => {
    (async () => {
      let [t, d, u, s] = await Promise.all([get('templates', metaDB), get('departments', metaDB), get('users', metaDB), get('settings', metaDB)]);
      if (!t) { t = buildDefaultTemplates(); await set('templates', t, metaDB); }
      if (!d) { d = DEFAULT_DEPARTMENTS; await set('departments', d, metaDB); }
      if (!u || !u.length) { u = [makeUser({ name: 'مدير النظام', username: 'admin', password: 'admin', role: 'admin', mustChange: true })]; await set('users', u, metaDB); }
      const r = (await entries(roundDB)).map(([, v]) => v);
      setTemplatesState(t); setDepartmentsState(d); setUsersState(u); setSettingsState({ ...DEFAULT_SETTINGS, ...(s || {}) });
      setRoundsState(r.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')));
      setReady(true);
    })();
  }, []);

  const user = useMemo(() => users.find((x) => x.id === userId && x.active) || null, [users, userId]);
  const isAdmin = user?.role === 'admin';

  // ── persistence helpers ──
  const setTemplates = useCallback(async (next) => { setTemplatesState(next); await set('templates', next, metaDB); }, []);
  const setDepartments = useCallback(async (next) => { setDepartmentsState(next); await set('departments', next, metaDB); }, []);
  const setUsers = useCallback(async (next) => { setUsersState(next); await set('users', next, metaDB); }, []);
  const saveSettings = useCallback(async (patch) => {
    setSettingsState((prev) => { const next = { ...prev, ...patch }; set('settings', next, metaDB); return next; });
  }, []);

  const saveTemplate = useCallback(async (tpl) => {
    const stamped = { ...tpl, updatedAt: new Date().toISOString() };
    setTemplatesState((prev) => {
      const i = prev.findIndex((x) => x.id === tpl.id);
      const next = i >= 0 ? prev.map((x) => (x.id === tpl.id ? stamped : x)) : [...prev, { ...stamped, order: prev.length }];
      set('templates', next, metaDB); return next;
    });
  }, []);
  const deleteTemplate = useCallback(async (id) => {
    setTemplatesState((prev) => { const next = prev.filter((x) => x.id !== id); set('templates', next, metaDB); return next; });
  }, []);

  const saveRound = useCallback(async (round) => {
    const r = { ...round, updatedAt: new Date().toISOString() };
    await set(r.id, r, roundDB);
    setRoundsState((prev) => [r, ...prev.filter((x) => x.id !== r.id)]);
    return r;
  }, []);
  const deleteRound = useCallback(async (id) => {
    await del(id, roundDB);
    setRoundsState((prev) => prev.filter((x) => x.id !== id));
  }, []);

  // ── auth ──
  const login = useCallback((username, password, remember) => {
    const u = users.find((x) => x.username === username.trim().toLowerCase());
    if (!u || !u.active || u.hash !== hashPassword(password, u.salt)) return false;
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, u.id);
    setUserId(u.id);
    return true;
  }, [users]);
  const logout = useCallback(() => { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); setUserId(null); }, []);

  const addUser = useCallback(async (data) => {
    if (users.some((x) => x.username === data.username.trim().toLowerCase())) throw new Error('اسم المستخدم مستخدم مسبقاً');
    await setUsers([...users, makeUser(data)]);
  }, [users, setUsers]);
  const updateUser = useCallback(async (id, patch) => {
    const next = users.map((x) => {
      if (x.id !== id) return x;
      const y = { ...x, ...patch };
      if (patch.password) { y.salt = makeSalt(); y.hash = hashPassword(patch.password, y.salt); delete y.password; }
      return y;
    });
    await setUsers(next);
  }, [users, setUsers]);
  const checkPassword = useCallback((id, pw) => { const u = users.find((x) => x.id === id); return !!u && u.hash === hashPassword(pw, u.salt); }, [users]);

  // ── backup ──
  const exportBackup = useCallback(() => ({
    app: 'hadithah-ipc-rounds', version: 1, exportedAt: new Date().toISOString(),
    templates, departments, settings, users, rounds: roundsRef.current,
  }), [templates, departments, settings, users]);

  const importBackup = useCallback(async (data, { replace = false } = {}) => {
    if (data?.app !== 'hadithah-ipc-rounds') throw new Error('الملف ليس نسخة احتياطية من هذا التطبيق');
    if (data.templates) await setTemplates(data.templates);
    if (data.departments) await setDepartments(data.departments);
    if (data.settings) await saveSettings(data.settings);
    if (data.users?.length) await setUsers(data.users);
    if (data.rounds) {
      if (replace) await clear(roundDB);
      await setMany(data.rounds.map((r) => [r.id, r]), roundDB);
      const all = (await entries(roundDB)).map(([, v]) => v);
      setRoundsState(all.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')));
    }
  }, [setTemplates, setDepartments, saveSettings, setUsers]);

  const resetTemplates = useCallback(async () => { await setTemplates(buildDefaultTemplates()); }, [setTemplates]);

  const value = {
    ready, user, isAdmin, templates, departments, users, settings, rounds,
    setTemplates, saveTemplate, deleteTemplate, setDepartments, saveSettings,
    saveRound, deleteRound, login, logout, addUser, updateUser, setUsers, checkPassword,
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
