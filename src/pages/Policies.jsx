// Staff page: policies & procedures library (every signed-in user can add; QR link managed by admins).
import { useEffect, useRef, useState } from 'react';
import { Plus, QrCode, Pencil, Trash2, FileText, Upload, X, Copy, Printer, Download, RefreshCw, Loader2, Library } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { Modal, Switch, useToast, useConfirm } from '../components/ui.jsx';
import { PolicyCard, PolicyDetail, FileViewer, usePolicyFilter, qrSvg, qrPng, printPoster } from '../components/policy.jsx';
import { POLICY_CATEGORIES, MAX_FILE_BYTES, ACCEPT, fmtSize, publicLink } from '../lib/policies.js';
import { api } from '../lib/api.js';
import { downloadBlob } from '../lib/utils.js';

export default function Policies() {
  const { policies, departments, user, isAdmin, mode, deletePolicy, getPolicyFile } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const { list, bar } = usePolicyFilter(policies, departments);
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null);
  const [file, setFile] = useState(null);
  const [qr, setQr] = useState(false);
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
          {isAdmin && <button className="btn" onClick={() => setQr(true)}><QrCode />باركود الاطلاع</button>}
          <button className="btn primary" onClick={() => setEdit({})}><Plus />سياسة جديدة</button>
        </div>
      </div>
      {policies.length ? bar : null}
      {list.length ? <div className="pgrid">{list.map((p) => <PolicyCard key={p.id} p={p} departments={departments} onClick={() => setView(p)} />)}</div>
        : <div className="glass empty"><Library /><b>{policies.length ? 'لا توجد نتائج' : 'لا توجد سياسات بعد'}</b>
            {policies.length ? 'جرّب كلمة بحث أو قسماً آخر.' : <>أضف أول سياسة بملف PDF أو صورة، وستظهر لكل الأقسام عبر الباركود.<div style={{ marginTop: 14 }}><button className="btn primary" onClick={() => setEdit({})}><Plus />سياسة جديدة</button></div></>}</div>}

      {current && !edit && <PolicyDetail p={current} departments={departments} onClose={() => setView(null)} onOpen={setFile}
        actions={canEdit(current) && <>
          <button className="btn danger" onClick={() => remove(current)}><Trash2 />حذف</button>
          <button className="btn" onClick={() => setEdit(current)}><Pencil />تعديل</button>
        </>} />}
      {edit && <PolicyEditor p={edit.id ? edit : null} onClose={() => setEdit(null)} onSaved={(p) => { setEdit(null); setView(p); }} />}
      {file && <FileViewer p={file} load={(onP) => getPolicyFile(file, onP)} onClose={() => setFile(null)} />}
      {qr && <QrModal onClose={() => setQr(false)} mode={mode} />}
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

function QrModal({ onClose, mode }) {
  const { settings, departments } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const [share, setShare] = useState(null);
  const [err, setErr] = useState('');
  const [dep, setDep] = useState('');
  const [svg, setSvg] = useState('');
  const url = share ? publicLink(share.token, dep) : '';
  const depName = departments.find((x) => x.id === dep)?.name;

  useEffect(() => { if (mode === 'server') api('policy-share').then(setShare).catch((e) => setErr(e.message)); }, [mode]);
  useEffect(() => { if (url) qrSvg(url).then(setSvg); }, [url]);

  const update = async (body) => { try { setShare(await api('policy-share', { method: 'POST', body })); return true; } catch (e) { toast(e.message, 'bad'); return false; } };
  const rotate = async () => {
    if (await confirm({ title: 'إنشاء رابط جديد؟', text: 'سيتوقف الباركود القديم عن العمل في كل الأقسام، وتحتاج لطباعة الباركود الجديد وتوزيعه.', ok: 'إنشاء رابط جديد', danger: true })) {
      if (await update({ rotate: true })) toast('تم إنشاء رابط جديد');
    }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast('تم نسخ الرابط'); } catch { toast('انسخ الرابط يدوياً', 'bad'); } };
  const png = async () => { const blob = await (await fetch(await qrPng(url))).blob(); downloadBlob(blob, `باركود_السياسات${depName ? `_${depName}` : ''}.png`); };

  return (
    <Modal title="باركود الاطلاع على السياسات" sub="من يمسح الرمز يرى السياسات فقط، دون تسجيل دخول ودون أي صلاحية أخرى" onClose={onClose} wide>
      {mode !== 'server' ? <div className="pnote warn">الباركود يعمل في النسخة المستضافة على الإنترنت فقط، لأن الجوالات تحتاج رابطاً تصل إليه.</div>
        : err ? <div className="pnote bad">{err}</div>
        : !share ? <div className="hint"><Loader2 className="spin" size={16} /> جارٍ التحميل…</div>
        : <div className="qrwrap">
            <div className={`qrbox ${share.enabled ? '' : 'off'}`}>
              {svg && <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />}
              {!share.enabled && <div className="qroff">الرابط موقوف</div>}
              <small>{depName || 'جميع الأقسام'}</small>
            </div>
            <div className="qrside">
              <label className="field"><span>القسم الذي سيُعلَّق فيه الباركود</span>
                <select className="select" value={dep} onChange={(e) => setDep(e.target.value)}>
                  <option value="">جميع الأقسام (باركود عام)</option>
                  {departments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                <small className="hint">يفتح على سياسات هذا القسم مع إمكانية عرض الكل.</small></label>
              <div className="qrlink en" dir="ltr">{url}</div>
              <div className="btn-row">
                <button className="btn primary" onClick={() => printPoster({ url, settings, depName })} disabled={!share.enabled}><Printer />طباعة ملصق A4</button>
                <button className="btn" onClick={png} disabled={!share.enabled}><Download />صورة PNG</button>
                <button className="btn" onClick={copy}><Copy />نسخ الرابط</button>
              </div>
              <div className="qrctl">
                <Switch on={share.enabled} onChange={(v) => update({ enabled: v })} label="تفعيل الرابط" />
                <span className="grow">{share.enabled ? 'الرابط مفعّل' : 'الرابط موقوف: لا يستطيع أحد فتحه'}</span>
                <button className="btn sm danger" onClick={rotate}><RefreshCw />رابط جديد</button>
              </div>
              <span className="hint">أنشئ الباركود من الرابط الرسمي للموقع، فهو الرابط الذي سيُفتح على الجوالات. «رابط جديد» يُبطل كل الباركودات المطبوعة سابقاً.</span>
            </div>
          </div>}
    </Modal>
  );
}
