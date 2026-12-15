// Staff page: policies & procedures library (every signed-in user can add; QR link managed by admins).
import { useEffect, useRef, useState } from 'react';
import { Plus, QrCode, Pencil, Trash2, FileText, Upload, X, Copy, Printer, Download, RefreshCw, Loader2, Library, ChevronRight, ChevronLeft, Building2, ListChecks, Globe, Search, Check } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { Modal, Switch, useToast, useConfirm } from '../components/ui.jsx';
import { PolicyCard, PolicyDetail, FileViewer, usePolicyFilter, qrSvg, qrPng, printPoster } from '../components/policy.jsx';
import { POLICY_CATEGORIES, MAX_FILE_BYTES, ACCEPT, fmtSize, publicLink } from '../lib/policies.js';
import { api } from '../lib/api.js';
import { downloadBlob, newId } from '../lib/utils.js';

export default function Policies() {
  const { policies, departments, user, isAdmin, mode, deletePolicy, getPolicyFile } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const { list, bar } = usePolicyFilter(policies, departments);
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null);
  const [file, setFile] = useState(null);
  const [qr, setQr] = useState(null); // null | {} | { preset }
  const canEdit = (p) => isAdmin || p.createdBy === user.id;
  const current = view && policies.find((x) => x.id === view.id);

  const remove = async (p) => {
    if (!(await confirm({ title: `حذف «${p.title}»؟`, text: 'ستُحذف السياسة وملفها، ولن تظهر في رابط الباركود.', ok: 'حذف', danger: true }))) return;
    try { await deletePolicy(p.id); setView(null); toast('تم حذف السياسة'); } catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <div className="page">
      <div className="ph">
        <div className="t"><span className="eyebrow">السياسات والإجراءات</span><h1>دليل السياسات</h1>
          <p><span className="num">{policies.length}</span> سياسة · يطّلع عليها أي قسم عبر الباركود دون تسجيل دخول</p></div>
        <div className="btn-row">
          {isAdmin && <button className="btn" onClick={() => setQr({})}><QrCode />باركودات الاطلاع</button>}
          <button className="btn primary" onClick={() => setEdit({})}><Plus />سياسة جديدة</button>
        </div>
      </div>
      {policies.length ? bar : null}
      {list.length ? <div className="pgrid">{list.map((p) => <PolicyCard key={p.id} p={p} departments={departments} onClick={() => setView(p)} />)}</div>
        : <div className="glass empty"><Library /><b>{policies.length ? 'لا توجد نتائج' : 'لا توجد سياسات بعد'}</b>
            {policies.length ? 'جرّب كلمة بحث أو قسماً آخر.' : <>أضف أول سياسة بملف PDF أو صورة، وستظهر لكل الأقسام عبر الباركود.<div style={{ marginTop: 14 }}><button className="btn primary" onClick={() => setEdit({})}><Plus />سياسة جديدة</button></div></>}</div>}

      {current && !edit && <PolicyDetail p={current} departments={departments} onClose={() => setView(null)} onOpen={setFile}
        actions={<>
          {canEdit(current) && <button className="btn danger" onClick={() => remove(current)}><Trash2 />حذف</button>}
          {canEdit(current) && <button className="btn" onClick={() => setEdit(current)}><Pencil />تعديل</button>}
          {isAdmin && <button className="btn" onClick={() => { setQr({ preset: { name: current.title, mode: 'pick', policyIds: [current.id] } }); setView(null); }}><QrCode />باركود</button>}
        </>} />}
      {edit && <PolicyEditor p={edit.id ? edit : null} onClose={() => setEdit(null)} onSaved={(p) => { setEdit(null); setView(p); }} />}
      {file && <FileViewer p={file} load={(onP) => getPolicyFile(file, onP)} onClose={() => setFile(null)} />}
      {qr && <QrManager onClose={() => setQr(null)} mode={mode} preset={qr.preset} />}
    </div>
  );
}

const EMPTY = { title: '', code: '', category: '', version: '', issueDate: '', reviewDate: '', owner: '', summary: '', departments: [], file: null };

function PolicyEditor({ p, onClose, onSaved }) {
  const { savePolicy, departments, policies } = useStore();
  const toast = useToast();
  const [d, setD] = useState(() => ({ ...EMPTY, ...(p || {}) }));
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(null); // upload progress 0..1
  const input = useRef();
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const all = !d.departments.length;
  const toggleDep = (id) => setD({ ...d, departments: d.departments.includes(id) ? d.departments.filter((x) => x !== id) : [...d.departments, id] });
  const cats = [...new Set([...POLICY_CATEGORIES, ...policies.map((x) => x.category).filter(Boolean)])];

  const pick = (f) => {
    if (!f) return;
    if (!ACCEPT.split(',').includes(f.type)) { toast('الملف يجب أن يكون PDF أو صورة', 'bad'); return; }
    if (f.size > MAX_FILE_BYTES) { toast(`حجم الملف أكبر من ${fmtSize(MAX_FILE_BYTES)}`, 'bad'); return; }
    setFile(f);
    if (!d.title.trim()) setD((x) => ({ ...x, title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') }));
  };
  const save = async () => {
    setBusy(0);
    try {
      const saved = await savePolicy({ ...d, title: d.title.trim() }, file, setBusy);
      toast(p ? 'تم تحديث السياسة' : 'تمت إضافة السياسة');
      onSaved(saved);
    } catch (e) { toast(e.message, 'bad'); setBusy(null); }
  };
  const ok = d.title.trim() && busy == null;
  const shown = file ? { name: file.name, size: file.size } : d.file;

  return (
    <Modal title={p ? 'تعديل السياسة' : 'سياسة جديدة'} sub="تظهر لكل الأقسام في صفحة الباركود فور الحفظ" onClose={busy == null ? onClose : undefined} wide footer={<>
      <button className="btn ghost" onClick={onClose} disabled={busy != null}>إلغاء</button>
      <button className="btn primary" onClick={save} disabled={!ok}>{busy != null ? <><Loader2 className="spin" />{file ? `جارٍ الرفع ${Math.round(busy * 100)}%` : 'جارٍ الحفظ…'}</> : 'حفظ'}</button>
    </>}>
      <div className="peditor">
        <div className={`dropzone ${shown ? 'has' : ''}`} onClick={() => input.current.click()}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
          <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
          {shown ? <>
            <FileText />
            <span className="grow"><b>{shown.name}</b><small className="num">{fmtSize(shown.size)}{file ? ' · ملف جديد' : ''}</small></span>
            <button type="button" className="btn sm ghost icon" aria-label="إزالة الملف" onClick={(e) => { e.stopPropagation(); setFile(null); if (!file) setD({ ...d, file: null }); }}><X /></button>
          </> : <><Upload /><span className="grow"><b>إرفاق ملف السياسة</b><small>PDF أو صورة · حتى {fmtSize(MAX_FILE_BYTES)}</small></span></>}
          {busy != null && file && <div className="vprog"><i style={{ width: `${Math.round(busy * 100)}%` }} /></div>}
        </div>
        <label className="field span2"><span>عنوان السياسة *</span><input className="input" value={d.title} onChange={set('title')} placeholder="مثال: سياسة نظافة الأيدي" /></label>
        <label className="field"><span>رقم السياسة</span><input className="input en" style={{ textAlign: 'right' }} value={d.code} onChange={set('code')} placeholder="IPC-001" autoCapitalize="characters" /></label>
        <label className="field"><span>التصنيف</span><input className="input" list="pol-cats" value={d.category} onChange={set('category')} placeholder="اختر أو اكتب" />
          <datalist id="pol-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist></label>
        <label className="field"><span>الإصدار</span><input className="input" value={d.version} onChange={set('version')} placeholder="1.0" inputMode="decimal" /></label>
        <label className="field"><span>الجهة المسؤولة / المُعِد</span><input className="input" value={d.owner} onChange={set('owner')} placeholder="إدارة مكافحة العدوى" /></label>
        <label className="field"><span>تاريخ الإصدار</span><input className="input" type="date" value={d.issueDate} onChange={set('issueDate')} /></label>
        <label className="field"><span>تاريخ المراجعة القادمة</span><input className="input" type="date" value={d.reviewDate} onChange={set('reviewDate')} /></label>
        <div className="field span2"><span>الأقسام المعنية</span>
          <div className="chips">
            <button type="button" className={`chip ${all ? 'on' : ''}`} onClick={() => setD({ ...d, departments: [] })}>جميع الأقسام</button>
            {departments.filter((x) => x.active !== false).map((x) => <button type="button" key={x.id} className={`chip ${d.departments.includes(x.id) ? 'on' : ''}`} onClick={() => toggleDep(x.id)}>{x.name}</button>)}
          </div></div>
        <label className="field span2"><span>ملخص أو نص السياسة</span><textarea className="textarea" rows={5} value={d.summary} onChange={set('summary')} placeholder="الغرض، النطاق، أهم الإجراءات… (اختياري إذا أرفقت ملفاً)" /></label>
      </div>
    </Modal>
  );
}

const MODES = [
  { id: 'pick', label: 'سياسات مختارة', I: ListChecks },
  { id: 'dept', label: 'سياسات قسم', I: Building2 },
  { id: 'all', label: 'كل السياسات', I: Globe },
];
function qrAllows(qr, p) {
  if (qr.mode === 'all') return true;
  const deps = p.departments || [];
  if (qr.mode === 'dept') return deps.includes(qr.dep) || (qr.includeGeneral !== false && !deps.length);
  return (qr.policyIds || []).includes(p.id);
}

/** Admin: every QR code is its own link that opens only its policies. */
function QrManager({ onClose, mode, preset }) {
  const { policies } = useStore();
  const toast = useToast();
  const [qrs, setQrs] = useState(null);
  const [err, setErr] = useState('');
  const [screen, setScreen] = useState(preset ? { edit: { ...preset } } : null); // null=list | {edit} | {show: id}
  useEffect(() => { if (mode === 'server') api('policy-qrs').then((d) => setQrs(d.qrs)).catch((e) => setErr(e.message)); }, [mode]);

  const save = async (qr, extra = {}) => {
    const id = qr.id || newId('qr');
    try {
      const { qr: saved } = await api(`policy-qrs/${encodeURIComponent(id)}`, { method: 'PUT', body: { qr, ...extra } });
      setQrs((l) => (l.some((x) => x.id === id) ? l.map((x) => (x.id === id ? saved : x)) : [...l, saved]));
      return saved;
    } catch (e) { toast(e.message, 'bad'); return null; }
  };
  const remove = async (id) => {
    try { await api(`policy-qrs/${encodeURIComponent(id)}`, { method: 'DELETE' }); setQrs((l) => l.filter((x) => x.id !== id)); setScreen(null); toast('تم حذف الباركود'); }
    catch (e) { toast(e.message, 'bad'); }
  };
  const count = (qr) => policies.filter((p) => qrAllows(qr, p)).length;
  const shown = screen?.show && qrs?.find((x) => x.id === screen.show);

  const title = screen?.edit ? (screen.edit.id ? 'تعديل الباركود' : 'باركود جديد') : shown ? shown.name : 'باركودات الاطلاع';
  const sub = screen?.edit ? 'اختر ما يظهر لمن يمسح هذا الباركود فقط' : shown ? 'من يمسح الرمز يرى هذه السياسات فقط، دون تسجيل دخول' : 'لكل باركود رابطه الخاص، ويعرض فقط السياسات المخصصة له';

  return (
    <Modal title={title} sub={sub} onClose={onClose} wide>
      {mode !== 'server' ? <div className="pnote warn">الباركود يعمل في النسخة المستضافة على الإنترنت فقط، لأن الجوالات تحتاج رابطاً تصل إليه.</div>
        : err ? <div className="pnote bad">{err}</div>
        : !qrs ? <div className="hint"><Loader2 className="spin" size={16} /> جارٍ التحميل…</div>
        : screen?.edit ? <QrEditor qr={screen.edit} count={count} onCancel={() => (screen.edit.id ? setScreen({ show: screen.edit.id }) : preset ? onClose() : setScreen(null))}
            onSave={async (d) => { const saved = await save(d); if (saved) { toast('تم حفظ الباركود'); setScreen({ show: saved.id }); } }} />
        : shown ? <QrShow qr={shown} n={count(shown)} onBack={() => setScreen(null)} onEdit={() => setScreen({ edit: { ...shown } })}
            onToggle={(v) => save(shown, { qr: { ...shown, enabled: v } })} onRotate={() => save(shown, { rotate: true })} onDelete={() => remove(shown.id)} />
        : <>
            <div className="btn-row" style={{ marginBottom: 12 }}>
              <button className="btn primary" onClick={() => setScreen({ edit: { name: '', mode: 'pick', policyIds: [], includeGeneral: true } })}><Plus />باركود جديد</button>
              <span className="hint">مثال: باركود لسياسات الطوارئ يُعلَّق في الطوارئ، أو باركود لسياسة واحدة يفتحها مباشرة.</span>
            </div>
            {qrs.length ? <div className="glass" style={{ padding: 4 }}>
              {qrs.map((x) => {
                const M = MODES.find((m) => m.id === x.mode) || MODES[0];
                const n = count(x);
                return (
                  <button key={x.id} className="listrow qrrow" onClick={() => setScreen({ show: x.id })}>
                    <span className="qri"><M.I /></span>
                    <span className="grow"><b>{x.name}</b><small>{M.label} · <span className="num">{n}</span> {n === 1 ? 'سياسة (تُفتح مباشرة)' : 'سياسة'}</small></span>
                    {x.enabled === false && <span className="tag bad">موقوف</span>}
                    <ChevronLeft className="go" />
                  </button>
                );
              })}
            </div> : <div className="glass empty"><QrCode /><b>لا توجد باركودات بعد</b>أنشئ باركوداً لقسم أو لسياسات محددة.</div>}
          </>}
    </Modal>
  );
}

function QrEditor({ qr, count, onSave, onCancel }) {
  const { policies, departments } = useStore();
  const [d, setD] = useState(qr);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const picked = new Set(d.policyIds || []);
  const toggle = (id) => { const s = new Set(picked); s.has(id) ? s.delete(id) : s.add(id); setD({ ...d, policyIds: [...s] }); };
  const list = policies.filter((p) => !q || `${p.code} ${p.title} ${p.category}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(picked.has(b.id)) - Number(picked.has(a.id)) || a.title.localeCompare(b.title, 'ar'));
  const depName = departments.find((x) => x.id === d.dep)?.name;
  const n = count(d);
  const ok = d.name.trim() && (d.mode !== 'pick' || picked.size) && (d.mode !== 'dept' || d.dep) && !busy;
  const setMode = (m) => setD({ ...d, mode: m, name: d.name || (m === 'all' ? 'جميع السياسات' : '') });
  return (
    <div className="qred">
      <label className="field"><span>اسم الباركود (يظهر أعلى الصفحة وعلى الملصق)</span>
        <input className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="مثال: سياسات قسم الطوارئ" /></label>
      <div className="field"><span>ماذا يعرض الباركود؟</span>
        <div className="qrmodes">{MODES.map((m) => <button type="button" key={m.id} className={d.mode === m.id ? 'on' : ''} onClick={() => setMode(m.id)}><m.I />{m.label}</button>)}</div></div>
      {d.mode === 'dept' && <>
        <label className="field"><span>القسم</span>
          <select className="select" value={d.dep || ''} onChange={(e) => { const nm = departments.find((x) => x.id === e.target.value)?.name; setD({ ...d, dep: e.target.value, name: !d.name || d.name.startsWith('سياسات ') ? `سياسات ${nm || ''}` : d.name }); }}>
            <option value="">اختر القسم…</option>{departments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select></label>
        <label className="qrchk"><input type="checkbox" checked={d.includeGeneral !== false} onChange={(e) => setD({ ...d, includeGeneral: e.target.checked })} />
          تضمين السياسات العامة (المخصصة لجميع الأقسام)</label>
        <span className="hint">تظهر تلقائياً أي سياسة تُضاف لاحقاً لهذا القسم{depName ? ` (${depName})` : ''}.</span>
      </>}
      {d.mode === 'pick' && <div className="field"><span>السياسات <span className="num">({picked.size})</span>{picked.size === 1 ? ' · تُفتح مباشرة عند المسح' : ''}</span>
        <div className="search"><Search /><input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن سياسة…" /></div>
        <div className="qrpick">{list.map((p) => (
          <button type="button" key={p.id} className={picked.has(p.id) ? 'on' : ''} onClick={() => toggle(p.id)}>
            <span className="box">{picked.has(p.id) && <Check />}</span>
            <span className="grow"><b>{p.title}</b><small>{[p.code, p.category].filter(Boolean).join(' · ')}</small></span>
          </button>))}
          {!list.length && <div className="hint" style={{ padding: 12 }}>لا توجد سياسات.</div>}
        </div></div>}
      {d.mode === 'all' && <span className="hint">يعرض كل السياسات مع إمكانية التصفية حسب القسم.</span>}
      <div className="mf">
        <span className="hint grow">سيعرض <span className="num">{n}</span> {n === 1 ? 'سياسة وتُفتح مباشرة' : 'سياسة'}</span>
        <button className="btn ghost" onClick={onCancel}>إلغاء</button>
        <button className="btn primary" disabled={!ok} onClick={async () => { setBusy(true); await onSave({ ...d, name: d.name.trim() }); setBusy(false); }}>{busy ? <Loader2 className="spin" /> : <Check />}حفظ</button>
      </div>
    </div>
  );
}

function QrShow({ qr, n, onBack, onEdit, onToggle, onRotate, onDelete }) {
  const { settings } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const [svg, setSvg] = useState('');
  const url = publicLink(qr.token);
  useEffect(() => { qrSvg(url).then(setSvg); }, [url]);
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast('تم نسخ الرابط'); } catch { toast('انسخ الرابط يدوياً', 'bad'); } };
  const png = async () => { const blob = await (await fetch(await qrPng(url))).blob(); downloadBlob(blob, `باركود_${qr.name}.png`); };
  const rotate = async () => { if (await confirm({ title: 'إنشاء رابط جديد لهذا الباركود؟', text: 'سيتوقف الباركود المطبوع حالياً عن العمل، وتحتاج لطباعة الجديد.', ok: 'إنشاء رابط جديد', danger: true })) { await onRotate(); toast('تم إنشاء رابط جديد'); } };
  const del = async () => { if (await confirm({ title: `حذف «${qr.name}»؟`, text: 'سيتوقف هذا الباركود عن العمل. لا تتأثر السياسات نفسها.', ok: 'حذف', danger: true })) onDelete(); };
  const on = qr.enabled !== false;
  return (
    <div className="qrwrap">
      <div className={`qrbox ${on ? '' : 'off'}`}>
        {svg && <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />}
        {!on && <div className="qroff">الباركود موقوف</div>}
        <small>{qr.name}</small>
      </div>
      <div className="qrside">
        <div className="pnote" style={{ background: 'rgba(43,170,226,.1)', color: 'var(--deep)', margin: 0 }}>
          {n === 1 ? 'يفتح السياسة وملفها مباشرة عند المسح.' : <>يعرض <span className="num">{n}</span> سياسة فقط عند المسح.</>}</div>
        <div className="qrlink en" dir="ltr">{url}</div>
        <div className="btn-row">
          <button className="btn primary" onClick={() => printPoster({ url, settings, label: qr.name, single: n === 1 })} disabled={!on}><Printer />طباعة ملصق A4</button>
          <button className="btn" onClick={png} disabled={!on}><Download />صورة PNG</button>
          <button className="btn" onClick={copy}><Copy />نسخ الرابط</button>
        </div>
        <div className="qrctl">
          <Switch on={on} onChange={onToggle} label="تفعيل الباركود" />
          <span className="grow">{on ? 'الباركود مفعّل' : 'موقوف: لا يستطيع أحد فتحه'}</span>
          <button className="btn sm" onClick={onEdit}><Pencil />تعديل</button>
          <button className="btn sm danger" onClick={rotate}><RefreshCw />رابط جديد</button>
          <button className="btn sm icon danger" onClick={del} aria-label="حذف"><Trash2 /></button>
        </div>
        <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={onBack}><ChevronRight />كل الباركودات</button>
        <span className="hint">تعديل السياسات المخصصة لا يغيّر الرابط، فيبقى الملصق المطبوع صالحاً.</span>
      </div>
    </div>
  );
}
