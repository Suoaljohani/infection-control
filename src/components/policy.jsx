// Policy cards, details and the file viewer, shared by the staff page and the public QR page.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { FileText, FileImage, CalendarClock, CalendarCheck2, Building2, UserRound, Download, ExternalLink, X, Loader2, ScrollText, Hash, Search } from 'lucide-react';
import QRCode from 'qrcode';
import { Modal } from './ui.jsx';
import { fmtShort } from '../lib/utils.js';
import { reviewState, fmtSize, isImage, policyText } from '../lib/policies.js';
import logo from '../assets/logo.svg';

const REVIEW = { overdue: ['bad', 'تجاوزت موعد المراجعة'], soon: ['warn', 'تقترب المراجعة'] };

export function deptLabel(p, departments) {
  const ids = p.departments || [];
  if (!ids.length) return 'جميع الأقسام';
  const names = ids.map((id) => departments.find((d) => d.id === id)?.name).filter(Boolean);
  return names.length > 2 ? `${names.slice(0, 2).join('، ')} +${names.length - 2}` : names.join('، ') || 'أقسام محددة';
}

export function PolicyCard({ p, departments, onClick }) {
  const rs = REVIEW[reviewState(p)];
  return (
    <button className="glass hover pcard" onClick={onClick}>
      <span className="pi">{p.file && isImage(p.file.mime) ? <FileImage /> : <FileText />}</span>
      <span className="pt">
        <span className="pmeta">
          {p.code && <span className="tag code">{p.code}</span>}
          {p.category && <span className="tag">{p.category}</span>}
          {rs && <span className={`tag ${rs[0]}`}>{rs[1]}</span>}
        </span>
        <b>{p.title}</b>
        <span className="psub">
          <span><Building2 size={12} /> {deptLabel(p, departments)}</span>
          {p.version && <span>الإصدار <span className="num">{p.version}</span></span>}
          {p.reviewDate && <span><CalendarClock size={12} /> مراجعة <span className="num">{fmtShort(p.reviewDate)}</span></span>}
        </span>
      </span>
    </button>
  );
}

/** Search box + category chips + department filter over a policy list. */
export function usePolicyFilter(policies, departments, initialDep = '') {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [dep, setDep] = useState(initialDep);
  const cats = useMemo(() => [...new Set(policies.map((p) => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')), [policies]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return policies
      .filter((p) => (!cat || p.category === cat) && (!dep || !(p.departments || []).length || p.departments.includes(dep)) && (!s || policyText(p, departments).includes(s)))
      .sort((a, b) => (a.code || '').localeCompare(b.code || '', 'ar', { numeric: true }) || a.title.localeCompare(b.title, 'ar'));
  }, [policies, departments, q, cat, dep]);
  const bar = (
    <>
      <div className="glass pfilters">
        <div className="search"><Search /><input className="input" placeholder="ابحث بعنوان السياسة أو رقمها…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="select" value={dep} onChange={(e) => setDep(e.target.value)} aria-label="القسم">
          <option value="">كل الأقسام</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      {cats.length > 1 && (
        <div className="chips" style={{ marginBottom: 16 }}>
          <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>الكل <span className="c num">{policies.length}</span></button>
          {cats.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c} <span className="c num">{policies.filter((p) => p.category === c).length}</span></button>)}
        </div>
      )}
    </>
  );
  return { list, bar, dep };
}

export function PolicyDetail({ p, departments, onOpen, onClose, actions }) {
  const rs = REVIEW[reviewState(p)];
  return (
    <Modal title={p.title} sub={[p.code, p.category].filter(Boolean).join(' · ')} onClose={onClose} wide footer={<>
      {actions}
      <button className="btn ghost" onClick={onClose}>إغلاق</button>
      {p.file && <button className="btn primary" onClick={() => onOpen(p)}><ScrollText />عرض الملف</button>}
    </>}>
      {rs && <div className={`pnote ${rs[0]}`}><CalendarClock size={16} />{rs[1]} — تاريخ المراجعة <span className="num">{fmtShort(p.reviewDate)}</span></div>}
      <div className="pfacts">
        {p.code && <div><span><Hash size={13} /> رقم السياسة</span><b className="en">{p.code}</b></div>}
        {p.version && <div><span>الإصدار</span><b className="num">{p.version}</b></div>}
        {p.issueDate && <div><span><CalendarCheck2 size={13} /> تاريخ الإصدار</span><b className="num">{fmtShort(p.issueDate)}</b></div>}
        {p.reviewDate && <div><span><CalendarClock size={13} /> المراجعة القادمة</span><b className="num">{fmtShort(p.reviewDate)}</b></div>}
        {p.owner && <div><span><UserRound size={13} /> الجهة المسؤولة</span><b>{p.owner}</b></div>}
        <div className="wide"><span><Building2 size={13} /> الأقسام المعنية</span><b>{(p.departments || []).length ? p.departments.map((id) => departments.find((d) => d.id === id)?.name).filter(Boolean).join('، ') : 'جميع الأقسام'}</b></div>
      </div>
      {p.summary && <div className="psum">{p.summary}</div>}
      {p.file
        ? <button className="pfile" onClick={() => onOpen(p)}>
            {isImage(p.file.mime) ? <FileImage /> : <FileText />}
            <span className="grow"><b>{p.file.name}</b><small className="num">{fmtSize(p.file.size)}</small></span>
            <ExternalLink size={18} />
          </button>
        : !p.summary && <div className="hint">لا يوجد ملف مرفق لهذه السياسة.</div>}
      {p.updatedAt && <div className="hint" style={{ marginTop: 12 }}>آخر تحديث <span className="num">{fmtShort(p.updatedAt)}</span>{p.updatedByName ? ` · ${p.updatedByName}` : ''}</div>}
    </Modal>
  );
}

/** Downloads (with progress) then shows a policy file. load(onProgress) → Blob. */
export function FileViewer({ p, load, onClose }) {
  const [state, setState] = useState({ pct: 0 });
  useEffect(() => {
    let url; let live = true;
    load((x) => live && setState({ pct: x }))
      .then((blob) => { if (!live) return; url = URL.createObjectURL(blob); setState({ url }); })
      .catch((e) => live && setState({ error: e.message || 'تعذر تحميل الملف' }));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
  const img = isImage(p.file.mime);
  const inlinePdf = !img && matchMedia('(pointer: fine)').matches; // phones open PDFs better in their own viewer
  return createPortal(
    <div className="viewer" role="dialog" aria-modal="true" aria-label={p.title}>
      <div className="glass strong vbar">
        <div className="vt"><b>{p.title}</b><small>{p.file.name}</small></div>
        {state.url && <>
          <a className="btn sm" href={state.url} target="_blank" rel="noopener"><ExternalLink />فتح</a>
          <a className="btn sm icon" href={state.url} download={p.file.name} aria-label="تنزيل"><Download /></a>
        </>}
        <button className="btn sm icon ghost" onClick={onClose} aria-label="إغلاق"><X /></button>
      </div>
      <div className="vbody">
        {state.error ? <div className="glass vmsg"><b>تعذر فتح الملف</b>{state.error}</div>
          : !state.url ? <div className="glass vmsg"><Loader2 className="spin" /><b>جارٍ تحميل الملف…</b><span className="num">{Math.round((state.pct || 0) * 100)}%</span>
              <div className="vprog"><i style={{ width: `${Math.round((state.pct || 0) * 100)}%` }} /></div></div>
          : img ? <img className="vimg" src={state.url} alt={p.title} />
          : inlinePdf ? <iframe className="vpdf" src={state.url} title={p.title} />
          : <div className="glass vmsg"><FileText /><b>الملف جاهز</b><span>{p.file.name} · <span className="num">{fmtSize(p.file.size)}</span></span>
              <a className="btn primary" href={state.url} target="_blank" rel="noopener"><ExternalLink />فتح الملف</a>
              <a className="btn" href={state.url} download={p.file.name}><Download />تنزيل</a></div>}
      </div>
    </div>,
    document.body,
  );
}

export const qrSvg = (text) => QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'M', margin: 1, color: { dark: '#17224A', light: '#ffffff' } });
export const qrPng = (text) => QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 2, width: 1200, color: { dark: '#17224A', light: '#ffffff' } });

/** A4 poster for a department wall: printed through #print-root. */
export async function printPoster({ url, settings, depName }) {
  const svg = await qrSvg(url);
  const host = document.getElementById('print-root');
  const root = createRoot(host);
  flushSync(() => root.render(
    <div className="poster" dir="rtl">
      <img className="plogo" src={logo} alt="" />
      <div className="pk">{settings.deptAr}</div>
      <h1>دليل السياسات والإجراءات</h1>
      <p>امسح الرمز بكاميرا الجوال للاطلاع على السياسات المعتمدة</p>
      {depName && <div className="pdep">{depName}</div>}
      <div className="pqr" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="pfoot"><b>{settings.hospitalAr}</b><span>للاطلاع فقط · لا يتطلب تسجيل دخول</span></div>
    </div>,
  ));
  const done = () => { root.unmount(); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 200));
  window.print();
}
