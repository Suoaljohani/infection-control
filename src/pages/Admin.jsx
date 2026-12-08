import { useRef, useState } from 'react';
import { ListChecks, Building2, Users, Settings, Plus, Pencil, Copy, Trash2, Download, Upload, RotateCcw, KeyRound, ShieldCheck, Database } from 'lucide-react';
import { useStore, go } from '../lib/store.jsx';
import { Icon, Switch, Modal, useToast, useConfirm } from '../components/ui.jsx';
import { CATEGORIES } from '../data/checklists.js';
import { downloadBlob, newId, readFileText, fmtShort } from '../lib/utils.js';
import { normPw } from '../lib/hash.js';

const TABS = [
  { id: 'checklists', ar: 'قوائم التدقيق', I: ListChecks },
  { id: 'departments', ar: 'الأقسام', I: Building2 },
  { id: 'users', ar: 'المستخدمون والصلاحيات', I: Users },
  { id: 'settings', ar: 'الإعدادات والنسخ الاحتياطي', I: Settings },
];

export default function Admin({ tab = 'checklists' }) {
  return (
    <div className="page">
      <div className="ph"><div className="t"><span className="eyebrow"><ShieldCheck size={14} />صلاحيات مدير النظام</span><h1>الإدارة</h1>
        <p>إضافة وتعديل قوائم التدقيق والأقسام والمستخدمين وإعدادات التقارير.</p></div></div>
      <div className="glass tabs">
        {TABS.map(({ id, ar, I }) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => go(`/admin/${id}`)}><I />{ar}</button>)}
      </div>
      {tab === 'departments' ? <Departments /> : tab === 'users' ? <UsersTab /> : tab === 'settings' ? <SettingsTab /> : <Checklists />}
    </div>
  );
}

function Checklists() {
  const { templates, saveTemplate, deleteTemplate, resetTemplates, setTemplates } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const fileRef = useRef();
  const sorted = [...templates].sort((a, b) => a.order - b.order);
  const dup = (t) => { const id = newId('t'); saveTemplate({ ...structuredClone(t), id, title: `${t.title} (نسخة)`, builtin: false, version: 1 }); toast('تم إنشاء نسخة'); };
  const del = async (t) => { if (await confirm({ title: `حذف "${t.title}"؟`, text: 'لن تتأثر الجولات السابقة لأنها تحتفظ بنسخة من القائمة وقت التدقيق.', ok: 'حذف', danger: true })) { deleteTemplate(t.id); toast('تم الحذف'); } };
  const reset = async () => { if (await confirm({ title: 'استعادة القوائم الافتراضية؟', text: 'ستُستبدل جميع القوائم الحالية بقوائم وزارة الصحة الافتراضية (تُحذف القوائم المضافة والتعديلات). الجولات السابقة لا تتأثر.', ok: 'استعادة', danger: true })) { await resetTemplates(); toast('تمت الاستعادة'); } };
  const exportJson = () => downloadBlob(new Blob([JSON.stringify({ app: 'hadithah-ipc-rounds', kind: 'templates', exportedAt: new Date().toISOString(), templates }, null, 2)], { type: 'application/json' }), `قوائم_التدقيق_${new Date().toISOString().slice(0, 10)}.json`);
  const importJson = async (file) => {
    try {
      const data = JSON.parse(await readFileText(file));
      const list = data.templates || (Array.isArray(data) ? data : null);
      if (!list?.length || !list[0].sections) throw new Error();
      const map = new Map(templates.map((t) => [t.id, t]));
      list.forEach((t) => map.set(t.id, t));
      await setTemplates([...map.values()]);
      toast(`تم استيراد ${list.length} قائمة`);
    } catch { toast('ملف غير صالح', 'bad'); }
  };
  const move = (t, d) => {
    const i = sorted.findIndex((x) => x.id === t.id), j = i + d;
    if (j < 0 || j >= sorted.length) return;
    const arr = [...sorted]; [arr[i], arr[j]] = [arr[j], arr[i]];
    setTemplates(arr.map((x, k) => ({ ...x, order: k })));
  };
  return (
    <>
      <div className="btn-row" style={{ marginBottom: 14 }}>
        <button className="btn primary" onClick={() => go('/admin/template/new')}><Plus />قائمة جديدة</button>
        <button className="btn" onClick={exportJson}><Download />تصدير القوائم</button>
        <button className="btn" onClick={() => fileRef.current.click()}><Upload />استيراد قوائم</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => { e.target.files[0] && importJson(e.target.files[0]); e.target.value = ''; }} />
        <span style={{ flex: 1 }} />
        <button className="btn ghost" onClick={reset}><RotateCcw />استعادة الافتراضي</button>
      </div>
      {CATEGORIES.map((c) => {
        const list = sorted.filter((t) => t.category === c.id);
        if (!list.length) return null;
        return (
          <div key={c.id} style={{ marginBottom: 18 }}>
            <h2 className="sec" style={{ marginTop: 8 }}>{c.ar} <small className="en">{c.en}</small></h2>
            <div className="glass" style={{ padding: 4 }}>
              {list.map((t) => {
                const n = t.sections.reduce((a, s) => a + s.items.length, 0);
                return (
                  <div className="listrow" key={t.id} style={{ '--c': t.color, opacity: t.active ? 1 : .55 }}>
                    <span className="ticon sm"><Icon name={t.icon} /></span>
                    <div className="grow"><b style={{ display: 'block' }}>{t.title}</b>
                      <span className="hint"><span className="en">{t.ref}</span> · <span className="num">{t.sections.length}</span> محاور · <span className="num">{n}</span> بند · إصدار <span className="num">{t.version || 1}</span>{t.builtin ? ' · وزارة الصحة' : ' · مخصصة'}</span></div>
                    <div className="btn-row">
                      <button className="btn ghost sm icon" onClick={() => move(t, -1)} title="أعلى">↑</button>
                      <button className="btn ghost sm icon" onClick={() => move(t, 1)} title="أسفل">↓</button>
                      <Switch on={t.active} onChange={(v) => saveTemplate({ ...t, active: v })} label="تفعيل" />
                      <button className="btn sm icon" onClick={() => go(`/admin/template/${t.id}`)} title="تعديل"><Pencil /></button>
                      <button className="btn sm icon" onClick={() => dup(t)} title="نسخ"><Copy /></button>
                      <button className="btn sm icon danger" onClick={() => del(t)} title="حذف"><Trash2 /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

function Departments() {
  const { departments, setDepartments, rounds } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const [name, setName] = useState('');
  const add = (e) => { e.preventDefault(); if (!name.trim()) return; setDepartments([...departments, { id: newId('d'), name: name.trim(), active: true }]); setName(''); toast('تمت إضافة القسم'); };
  const upd = (id, patch) => setDepartments(departments.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const del = async (d) => {
    const used = rounds.some((r) => r.departmentId === d.id);
    if (await confirm({ title: `حذف قسم "${d.name}"؟`, text: used ? 'توجد جولات مرتبطة بهذا القسم وستبقى محفوظة باسمه. يُفضّل إيقافه بدلاً من الحذف.' : 'سيُحذف القسم من القائمة.', ok: 'حذف', danger: true }))
      setDepartments(departments.filter((x) => x.id !== d.id));
  };
  return (
    <>
      <form className="glass pad btn-row" style={{ marginBottom: 14 }} onSubmit={add}>
        <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="اسم القسم أو الوحدة الجديدة" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn primary"><Plus />إضافة</button>
      </form>
      <div className="glass" style={{ padding: 4 }}>
        {departments.map((d) => (
          <div className="listrow" key={d.id} style={{ opacity: d.active ? 1 : .55 }}>
            <Building2 size={18} color="var(--blue)" />
            <input className="input grow" style={{ height: 38, background: 'transparent', borderColor: 'transparent' }} value={d.name} onChange={(e) => upd(d.id, { name: e.target.value })} aria-label="اسم القسم" />
            <span className="hint num">{rounds.filter((r) => r.departmentId === d.id).length} جولة</span>
            <Switch on={d.active} onChange={(v) => upd(d.id, { active: v })} label="تفعيل" />
            <button className="btn sm icon danger" onClick={() => del(d)} title="حذف"><Trash2 /></button>
          </div>
        ))}
      </div>
    </>
  );
}

function UsersTab() {
  const { users, user: me, addUser, updateUser, deleteUser } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const [modal, setModal] = useState(null);
  const [creds, setCreds] = useState(null);
  const admins = users.filter((u) => u.role === 'admin' && u.active).length;
  const del = async (u) => { if (await confirm({ title: `حذف المستخدم ${u.name}؟`, text: 'تبقى جولاته محفوظة باسمه.', ok: 'حذف', danger: true })) { try { await deleteUser(u.id); toast('تم الحذف'); } catch (e) { toast(e.message, 'bad'); } } };
  return (
    <>
      <div className="btn-row" style={{ marginBottom: 14 }}>
        <button className="btn primary" onClick={() => setModal({})}><Plus />مستخدم جديد</button>
        <span className="hint">المدير: يضيف ويعدل القوائم والأقسام والمستخدمين ويحذف الجولات · المدقق: ينفذ الجولات ويصدر التقارير.</span>
      </div>
      <div className="glass" style={{ padding: 4 }}>
        {users.map((u) => (
          <div className="listrow" key={u.id} style={{ opacity: u.active ? 1 : .55 }}>
            <span className="avatar">{u.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('')}</span>
            <div className="grow"><b style={{ display: 'block' }}>{u.name}{u.id === me.id && <span className="tag" style={{ marginInlineStart: 6 }}>أنت</span>}</b>
              <span className="hint"><span className="en">{u.username}</span> · أُنشئ <span className="num">{fmtShort(u.createdAt)}</span></span></div>
            <span className={`tag ${u.role === 'admin' ? '' : 'good'}`}>{u.role === 'admin' ? 'مدير النظام' : 'مدقق'}</span>
            <button className="btn sm" onClick={() => setModal(u)}><Pencil />تعديل</button>
            <Switch on={u.active} onChange={(v) => (u.id === me.id || (u.role === 'admin' && !v && admins <= 1)) ? toast('لا يمكن إيقاف هذا الحساب', 'bad') : updateUser(u.id, { active: v }).catch((e) => toast(e.message, 'bad'))} label="تفعيل" />
            <button className="btn sm icon danger" disabled={u.id === me.id} onClick={() => del(u)} title="حذف"><Trash2 /></button>
          </div>
        ))}
      </div>
      {modal && <UserModal u={modal.id ? modal : null} onClose={() => setModal(null)} onSave={async (data) => {
        try {
          if (modal.id) {
            if (modal.role === 'admin' && data.role !== 'admin' && admins <= 1) throw new Error('يجب بقاء مدير واحد على الأقل');
            await updateUser(modal.id, { name: data.name, role: data.role, ...(data.password ? { password: data.password, mustChange: data.mustChange } : {}) });
          } else await addUser(data);
          toast('تم الحفظ'); setModal(null);
          if (data.password) setCreds({ name: data.name, username: (modal.username || data.username).trim().toLowerCase(), password: normPw(data.password) });
        } catch (e) { toast(e.message, 'bad'); }
      }} />}
      {creds && <CredsModal c={creds} onClose={() => setCreds(null)} />}
    </>
  );
}

/** The exact sign-in details as stored, so the admin hands over what will actually work. */
function CredsModal({ c, onClose }) {
  const toast = useToast();
  const text = `${c.name}\nاسم المستخدم: ${c.username}\nكلمة المرور: ${c.password}\n${location.origin}${location.pathname}`;
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast('تم النسخ'); } catch { toast('انسخ البيانات يدوياً', 'bad'); } };
  return (
    <Modal title="بيانات الدخول" sub="أرسلها للمستخدم كما هي تماماً" onClose={onClose} footer={<>
      <button className="btn ghost" onClick={onClose}>إغلاق</button>
      <button className="btn primary" onClick={copy}><Copy />نسخ</button>
    </>}>
      <div style={{ display: 'grid', gap: 10 }}>
        <div className="listrow"><span className="grow">اسم المستخدم</span><b className="en" style={{ fontSize: 17 }}>{c.username}</b></div>
        <div className="listrow"><span className="grow">كلمة المرور</span><b className="en" style={{ fontSize: 17 }}>{c.password}</b></div>
        <span className="hint">اسم المستخدم بأحرف صغيرة، وكلمة المرور حساسة لحالة الأحرف (A تختلف عن a). سيُطلب منه تغييرها عند أول دخول إذا كان الخيار مفعّلاً.</span>
      </div>
    </Modal>
  );
}

function UserModal({ u, onClose, onSave }) {
  const [d, setD] = useState({ name: u?.name || '', username: u?.username || '', role: u?.role || 'auditor', password: '', mustChange: true });
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const ok = d.name.trim() && d.username.trim() && (u || d.password.length >= 6) && (!d.password || d.password.length >= 6);
  return (
    <Modal title={u ? 'تعديل مستخدم' : 'مستخدم جديد'} onClose={onClose} footer={<>
      <button className="btn ghost" onClick={onClose}>إلغاء</button>
      <button className="btn primary" disabled={!ok} onClick={() => onSave(d)}>حفظ</button>
    </>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <label className="field"><span>الاسم الكامل</span><input className="input" value={d.name} onChange={set('name')} /></label>
        <div className="grid2">
          <label className="field"><span>اسم المستخدم</span><input className="input en" style={{ textAlign: 'right' }} value={d.username} onChange={set('username')} disabled={!!u} autoCapitalize="none" autoCorrect="off" spellCheck={false} /></label>
          <label className="field"><span>الصلاحية</span><select className="select" value={d.role} onChange={set('role')}><option value="auditor">مدقق مكافحة العدوى</option><option value="admin">مدير النظام</option></select></label>
        </div>
        <label className="field"><span>{u ? 'كلمة مرور جديدة (اتركها فارغة للإبقاء)' : 'كلمة المرور (6 أحرف على الأقل)'}</span>
          <input className="input en" style={{ textAlign: 'right' }} type="text" value={d.password} onChange={set('password')} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></label>
        {d.password && <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={d.mustChange} onChange={(e) => setD({ ...d, mustChange: e.target.checked })} />مطالبة المستخدم بتغييرها عند الدخول<KeyRound size={14} /></label>}
      </div>
    </Modal>
  );
}

function SettingsTab() {
  const { settings, saveSettings, exportBackup, importBackup, rounds, mode } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const fileRef = useRef();
  const set = (k, num) => (e) => saveSettings({ [k]: num ? Number(e.target.value) : e.target.value });
  const backup = () => downloadBlob(new Blob([JSON.stringify(exportBackup())], { type: 'application/json' }), `نسخة_احتياطية_جولات_مكافحة_العدوى_${new Date().toISOString().slice(0, 10)}.json`);
  const restore = async (file) => {
    try {
      const data = JSON.parse(await readFileText(file));
      const replace = await confirm({ title: 'استعادة النسخة الاحتياطية', text: `تحتوي النسخة على ${data.rounds?.length || 0} جولة. اختر "استبدال" لمسح الجولات الحالية واستبدالها، أو "إلغاء" للدمج مع الجولات الموجودة.`, ok: 'استبدال', danger: true });
      if (mode === 'server') toast('جارٍ رفع النسخة إلى الخادم…');
      await importBackup(data, { replace });
      toast('تمت الاستعادة بنجاح');
    } catch (e) { toast(e.message || 'ملف غير صالح', 'bad'); }
  };
  const size = Math.round(JSON.stringify(rounds).length / 1024);
  return (
    <div className="split">
      <div className="glass pad" style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
        <b style={{ color: 'var(--navy)' }}>بيانات المنشأة (تظهر في التقارير)</b>
        <div className="grid2">
          <label className="field"><span>اسم المستشفى</span><input className="input" value={settings.hospitalAr} onChange={set('hospitalAr')} /></label>
          <label className="field"><span>Hospital name (EN)</span><input className="input en" value={settings.hospitalEn} onChange={set('hospitalEn')} /></label>
          <label className="field"><span>التجمع الصحي</span><input className="input" value={settings.clusterAr} onChange={set('clusterAr')} /></label>
          <label className="field"><span>الإدارة</span><input className="input" value={settings.deptAr} onChange={set('deptAr')} /></label>
        </div>
        <b style={{ color: 'var(--navy)', marginTop: 6 }}>حدود التقييم</b>
        <div className="grid2">
          <label className="field"><span>ممتاز إذا ≥ (%)</span><input className="input num" type="number" min={50} max={100} value={settings.thresholdGood} onChange={set('thresholdGood', true)} /></label>
          <label className="field"><span>يحتاج تحسين إذا ≥ (%)</span><input className="input num" type="number" min={0} max={100} value={settings.thresholdWarn} onChange={set('thresholdWarn', true)} /></label>
        </div>
        <label className="listrow" style={{ padding: '6px 0' }}><span className="grow">إظهار النص الإنجليزي للبنود (في الجولة والتقرير)</span><Switch on={settings.showEnglish} onChange={(v) => saveSettings({ showEnglish: v })} label="الإنجليزية" /></label>
        <label className="listrow" style={{ padding: '6px 0' }}><span className="grow">توقيع المسؤول إلزامي عند إنهاء الجولة</span><Switch on={settings.requireSignature} onChange={(v) => saveSettings({ requireSignature: v })} label="التوقيع" /></label>
      </div>
      <div className="glass pad" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
        <b style={{ color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}><Database size={18} />النسخ الاحتياطي ونقل البيانات</b>
        {mode === 'server'
          ? <p className="hint" style={{ margin: 0 }}>البيانات محفوظة في قاعدة بيانات الخادم ومشتركة بين جميع الأجهزة (<span className="num">{rounds.length}</span> جولة). النسخة الاحتياطية تشمل القوائم والأقسام والإعدادات والجولات؛ الحسابات تُدار من تبويب المستخدمين ولا تُضمَّن فيها.</p>
          : <p className="hint" style={{ margin: 0 }}>البيانات محفوظة في هذا المتصفح على هذا الجهاز (<span className="num">{rounds.length}</span> جولة · ~<span className="num">{size}</span> KB). صدّر نسخة احتياطية بانتظام، واستخدمها لنقل القوائم والجولات والمستخدمين إلى جهاز آخر.</p>}
        <button className="btn primary" onClick={backup}><Download />تنزيل نسخة احتياطية كاملة</button>
        <button className="btn" onClick={() => fileRef.current.click()}><Upload />استعادة من نسخة احتياطية</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => { e.target.files[0] && restore(e.target.files[0]); e.target.value = ''; }} />
      </div>
    </div>
  );
}
