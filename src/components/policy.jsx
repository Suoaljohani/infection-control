// Policy cards, details and the file viewer, shared by the staff page and the public QR page.
import { useEffect, useMemo, useRef, useState } from 'react';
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
export function usePolicyFilter(policies, departments, { initialDep = '', showDep = true } = {}) {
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
      <div className={`glass pfilters ${showDep ? '' : 'one'}`}>
        <div className="search"><Search /><input className="input" placeholder="ابحث بعنوان السياسة أو رقمها…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {showDep && <select className="select" value={dep} onChange={(e) => setDep(e.target.value)} aria-label="القسم">
          <option value="">كل الأقسام</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>}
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

/** Review notice, facts grid and summary of a policy. */
export function PolicyFacts({ p, departments }) {
  const rs = REVIEW[reviewState(p)];
  return (
    <>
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
    </>
  );
}

export function PolicyDetail({ p, departments, onOpen, onClose, actions }) {
  return (
    <Modal title={p.title} sub={[p.code, p.category].filter(Boolean).join(' · ')} onClose={onClose} wide footer={<>
      {actions}
      <button className="btn ghost" onClick={onClose}>إغلاق</button>
      {p.file && <button className="btn primary" onClick={() => onOpen(p)}><ScrollText />عرض الملف</button>}
    </>}>
      <PolicyFacts p={p} departments={departments} />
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

/** Loads a policy file (with progress) into an object URL. load(onProgress) → Blob. */
function usePolicyBlob(p, load) {
  const [state, setState] = useState({ pct: 0 });
  useEffect(() => {
    if (!p.file) return undefined;
    let url; let live = true;
    load((x) => live && setState({ pct: x }))
      .then((blob) => { if (!live) return; url = URL.createObjectURL(blob); setState({ url, blob }); })
      .catch((e) => live && setState({ error: e.message || 'تعذر تحميل الملف' }));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [p.id, p.file?.uploadedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

// Desktop browsers show PDFs well in an iframe. Phones don't (iOS shows one page, Android
// downloads), so there the pages are drawn with PDF.js, loaded from /pdfjs/ only when needed.
const nativePdf = () => matchMedia('(pointer: fine)').matches;
let pdfjsP;
const loadPdfjs = () => (pdfjsP ||= (async () => {
  const base = new URL('pdfjs/', location.origin + location.pathname).href;
  const m = await import(/* @vite-ignore */ `${base}pdf.min.mjs`);
  m.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
  return { m, base };
})().catch((e) => { pdfjsP = null; throw e; }));

const scrollParent = (el) => {
  for (let n = el; n && n !== document.body; n = n.parentElement) if (/(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n; // the page itself scrolls: null = viewport
  return null;
};

function PdfPage({ doc, n, size, root }) {
  const box = useRef(null); const cv = useRef(null);
  useEffect(() => {
    let task; let drawn = false; let live = true;
    const draw = async () => {
      if (drawn) return; drawn = true;
      const pg = await doc.getPage(n); if (!live || !drawn) return;
      const css = box.current.clientWidth || 360;
      const px = Math.min(css * Math.min(devicePixelRatio || 1, 2) * 1.3, 1700); // sharp enough to pinch-zoom, light on memory
      const v = pg.getViewport({ scale: px / pg.getViewport({ scale: 1 }).width });
      const c = cv.current; c.width = Math.floor(v.width); c.height = Math.floor(v.height);
      task = pg.render({ canvasContext: c.getContext('2d'), viewport: v });
      try { await task.promise; } catch { /* cancelled while scrolling */ }
    };
    const clear = () => { if (!drawn) return; drawn = false; task?.cancel(); const c = cv.current; if (c) { c.width = 0; c.height = 0; } };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? draw() : clear()), { root, rootMargin: '150% 0px' });
    io.observe(box.current);
    return () => { live = false; io.disconnect(); task?.cancel(); };
  }, [doc, n, root]);
  return <div ref={box} className="pdfpage" style={{ aspectRatio: `${size.w} / ${size.h}` }}><canvas ref={cv} width={0} height={0} aria-label={`صفحة ${n}`} /></div>;
}

/** All pages of a PDF, drawn as the reader scrolls to them. */
function PdfPages({ blob, fallback }) {
  const wrap = useRef(null);
  const [st, setSt] = useState({});
  useEffect(() => {
    let doc; let live = true;
    (async () => {
      const { m, base } = await loadPdfjs();
      doc = await m.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: `${base}cmaps/`, cMapPacked: true,
        standardFontDataUrl: `${base}standard_fonts/`, isEvalSupported: false,
        disableFontFace: true, useSystemFonts: false }).promise; // glyphs drawn as outlines: same result on every phone, Arabic shaping kept
      const sizes = [];
      for (let i = 1; i <= doc.numPages; i++) { const v = (await doc.getPage(i)).getViewport({ scale: 1 }); sizes.push({ w: v.width, h: v.height }); }
      if (live) setSt({ doc, sizes, root: scrollParent(wrap.current) });
    })().catch(() => live && setSt({ error: true }));
    return () => { live = false; doc?.destroy(); };
  }, [blob]);
  if (st.error) return fallback;
  return (
    <div ref={wrap} className="pdfpages">
      {!st.doc ? <div className="glass vmsg"><Loader2 className="spin" /><b>جارٍ عرض الصفحات…</b></div>
        : st.sizes.map((size, i) => <PdfPage key={i} doc={st.doc} n={i + 1} size={size} root={st.root} />)}
    </div>
  );
}

function FileBody({ p, state, frameClass = 'vpdf' }) {
  const img = isImage(p.file.mime);
  const pct = Math.round((state.pct || 0) * 100);
  if (state.error) return <div className="glass vmsg"><b>تعذر فتح الملف</b>{state.error}</div>;
  if (!state.url) return <div className="glass vmsg"><Loader2 className="spin" /><b>جارٍ تحميل الملف…</b><span className="num">{pct}%</span><div className="vprog"><i style={{ width: `${pct}%` }} /></div></div>;
  if (img) return <img className="vimg" src={state.url} alt={p.title} />;
  if (nativePdf()) return <iframe className={frameClass} src={state.url} title={p.title} />;
  const ready = ( // only if PDF.js can't run (e.g. the app opened as a local file)
    <div className="glass vmsg"><FileText /><b>الملف جاهز</b><span>{p.file.name} · <span className="num">{fmtSize(p.file.size)}</span></span>
      <a className="btn primary" href={state.url} target="_blank" rel="noopener"><ExternalLink />فتح الملف</a>
      <a className="btn" href={state.url} download={p.file.name}><Download />تنزيل</a></div>
  );
  return <PdfPages blob={state.blob} fallback={ready} />;
}

/** One policy shown as a page, its file opening straight away (QR made for a single policy). */
export function PolicyPage({ p, departments, load }) {
  const state = usePolicyBlob(p, load);
  return (
    <div className="ppage">
      <div className="glass strong ppage-head">
        <div className="ppage-top">
          <span className="grow">
            <span className="pmeta">{p.code && <span className="tag code">{p.code}</span>}{p.category && <span className="tag">{p.category}</span>}</span>
            <h1>{p.title}</h1>
          </span>
          {state.url && <a className="btn sm icon" href={state.url} download={p.file.name} aria-label="تنزيل الملف" title="تنزيل"><Download /></a>}
        </div>
        {p.file
          ? <details className="ppage-more"><summary>معلومات السياسة</summary><PolicyFacts p={p} departments={departments} /></details>
          : <PolicyFacts p={p} departments={departments} />}
      </div>
      {p.file && <div className="ppage-file"><FileBody p={p} state={state} frameClass="vpdf tall" /></div>}
    </div>
  );
}

/** Downloads (with progress) then shows a policy file. load(onProgress) → Blob. */
export function FileViewer({ p, load, onClose }) {
  const state = usePolicyBlob(p, load);
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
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
      <div className="vbody"><FileBody p={p} state={state} /></div>
    </div>,
    document.body,
  );
}

export const qrSvg = (text) => QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'M', margin: 1, color: { dark: '#17224A', light: '#ffffff' } });
export const qrPng = (text) => QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 2, width: 1200, color: { dark: '#17224A', light: '#ffffff' } });

/** A4 poster for a department wall: printed through #print-root. */
export async function printPoster({ url, settings, label, single }) {
  const svg = await qrSvg(url);
  const host = document.getElementById('print-root');
  const root = createRoot(host);
  flushSync(() => root.render(
    <div className="poster" dir="rtl">
      <img className="plogo" src={logo} alt="" />
      <div className="pk">{settings.deptAr}</div>
      <h1>{single ? 'السياسة المعتمدة' : 'دليل السياسات والإجراءات'}</h1>
      <p>{single ? 'امسح الرمز بكاميرا الجوال لفتح السياسة مباشرة' : 'امسح الرمز بكاميرا الجوال للاطلاع على السياسات المعتمدة'}</p>
      {label && <div className="pdep">{label}</div>}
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
