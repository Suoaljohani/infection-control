import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as L from 'lucide-react';
import { band, BAND_LABEL, fmtPct } from '../lib/score.js';

export const ICONS = ['Hand', 'Shield', 'DoorClosed', 'Syringe', 'Wind', 'BriefcaseMedical', 'Droplet', 'Activity', 'Scissors', 'Bug', 'Waves',
  'Stethoscope', 'FlaskConical', 'Smile', 'Pill', 'Sparkles', 'Trash2', 'CookingPot', 'Shirt', 'Package', 'Archive', 'HardHat', 'Flame',
  'ScanSearch', 'ClipboardCheck', 'ShieldCheck', 'Building2', 'Baby', 'Bed', 'Ambulance', 'HeartPulse', 'Microscope', 'Thermometer', 'Bone',
  'Eye', 'Brain', 'Users', 'ListChecks'];
export const SWATCHES = ['#2BAAE2', '#1691D0', '#0751A0', '#283A83', '#3AC0C3', '#057590', '#04A67A', '#51938B', '#9ECC3B', '#F2B233', '#E8665A', '#C2477B', '#7B6CF6'];

export function Icon({ name, ...p }) {
  const C = L[name] || L.ClipboardCheck;
  return <C aria-hidden="true" {...p} />;
}

// ── toasts ──
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((msg, kind = 'good') => {
    const id = Math.random();
    setList((l) => [...l, { id, msg, kind }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>{t.kind === 'bad' ? <L.AlertTriangle /> : <L.CircleCheck />}{t.msg}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Modal({ title, sub, onClose, children, footer, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose?.();
    addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
  // rendered at <body>: .page keeps an animated transform, which would trap position:fixed inside it
  return createPortal(
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`glass modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="mh">
          <div><h2>{title}</h2>{sub && <div className="hint">{sub}</div>}</div>
          {onClose && <button className="btn ghost icon sm" onClick={onClose} aria-label="إغلاق"><L.X /></button>}
        </div>
        {children}
        {footer && <div className="mf">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

// Promise-based confirm dialog
const ConfirmCtx = createContext(null);
export const useConfirm = () => useContext(ConfirmCtx);
export function ConfirmProvider({ children }) {
  const [st, setSt] = useState(null);
  const ask = useCallback((opts) => new Promise((resolve) => setSt({ ...opts, resolve })), []);
  const close = (v) => { st?.resolve(v); setSt(null); };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {st && (
        <Modal title={st.title} onClose={() => close(false)} footer={<>
          <button className="btn ghost" onClick={() => close(false)}>إلغاء</button>
          <button className={`btn ${st.danger ? 'danger' : 'primary'}`} onClick={() => close(true)}>{st.ok || 'تأكيد'}</button>
        </>}>
          <p style={{ margin: 0, color: 'var(--ink-2)' }}>{st.text}</p>
        </Modal>
      )}
    </ConfirmCtx.Provider>
  );
}

export function Switch({ on, onChange, label }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

export function Ring({ value, size = 58, stroke = 5, color = 'var(--blue)', label }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(40,58,131,.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.22,.9,.3,1)' }} />
      </svg>
      <div className="rv"><div><span className="num">{value == null ? '—' : `${value >= 99.95 || Number.isInteger(value) ? Math.round(value) : value.toFixed(1)}%`}</span>{label && <small>{label}</small>}</div></div>
    </div>
  );
}

export function ScorePill({ pct, settings }) {
  const b = band(pct, settings);
  const I = b === 'good' ? L.CircleCheck : b === 'warn' ? L.AlertTriangle : b === 'bad' ? L.CircleX : L.CircleMinus;
  return <span className={`pill ${b}`}><I /> <span className="num">{fmtPct(pct)}</span> · {BAND_LABEL[b]}</span>;
}

// ── tooltip for charts ──
export function useTip() {
  const [tip, setTip] = useState(null);
  const show = (e, html) => setTip({ x: e.clientX, y: e.clientY, html });
  const hide = () => setTip(null);
  const node = tip ? <div className="tip" style={{ left: tip.x, top: tip.y }}>{tip.html}</div> : null;
  return { show, hide, node };
}

/** Horizontal bars: one series (compliance %), threshold marker, hover tooltip. */
export function Bars({ rows, settings, max = 100, unit = '%', threshold }) {
  const { show, hide, node } = useTip();
  if (!rows.length) return <div className="empty" style={{ padding: 20 }}>لا توجد بيانات في هذه الفترة</div>;
  return (
    <div className="bars">
      {rows.map((r) => {
        const b = unit === '%' ? band(r.value, settings) : null;
        const color = unit === '%' ? `var(--${b === 'good' ? 'good' : b === 'warn' ? 'warn' : 'bad'})` : 'var(--blue)';
        return (
          <div className="bar" key={r.key} onMouseMove={(e) => show(e, <><b className="num">{unit === '%' ? fmtPct(r.value) : r.value}</b> · {r.label}{r.sub ? <><br />{r.sub}</> : null}</>)} onMouseLeave={hide}>
            <span className="bl" title={r.label}>{r.label}</span>
            <span className="bt">
              <i style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%`, background: color }} />
              {threshold != null && <span className="th" style={{ insetInlineStart: `${(threshold / max) * 100}%` }} />}
            </span>
            <span className="bv num">{unit === '%' ? fmtPct(r.value) : r.value}</span>
          </div>
        );
      })}
      {node}
    </div>
  );
}

/** Single-series line (monthly compliance) with crosshair tooltip. */
export function TrendLine({ points, settings, height = 220 }) {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  const [hover, setHover] = useState(null);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current); return () => ro.disconnect();
  }, []);
  if (!points.length) return <div className="empty" style={{ padding: 20 }}>لا توجد بيانات في هذه الفترة</div>;
  const pad = { t: 16, r: 36, b: 30, l: 12 };
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b;
  const lo = Math.max(0, Math.floor(Math.min(...points.map((p) => p.value), settings.thresholdWarn) / 10) * 10 - 10);
  const x = (i) => pad.l + (points.length === 1 ? iw / 2 : (iw * i) / (points.length - 1));
  const y = (v) => pad.t + ih - ((v - lo) / (100 - lo)) * ih;
  // RTL reading: time runs right → left
  const X = (i) => w - x(i);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${X(i)},${y(p.value)}`).join(' ');
  const ticks = [lo, lo + (100 - lo) / 2, 100].map((v) => Math.round(v));
  const onMove = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    let best = 0, bd = Infinity;
    points.forEach((_, i) => { const d = Math.abs(X(i) - mx); if (d < bd) { bd = d; best = i; } });
    setHover(best);
  };
  const hp = hover != null ? points[hover] : null;
  return (
    <div ref={ref} style={{ position: 'relative' }} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
      <svg width={w} height={height} style={{ display: 'block' }} role="img" aria-label="اتجاه نسبة الامتثال الشهري">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.r - 30} x2={w - pad.l} y1={y(t)} y2={y(t)} stroke="rgba(40,58,131,.08)" />
            <text x={4} y={y(t) + 4} fontSize="11" fill="var(--ink-3)" style={{ direction: 'ltr' }}>{t}%</text>
          </g>
        ))}
        <line x1={pad.r - 30} x2={w - pad.l} y1={y(settings.thresholdGood)} y2={y(settings.thresholdGood)} stroke="rgba(23,34,74,.4)" strokeDasharray="4 4" />
        <defs>
          <linearGradient id="tl-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1691D0" stopOpacity=".16" /><stop offset="1" stopColor="#1691D0" stopOpacity="0" /></linearGradient>
        </defs>
        {points.length > 1 && <path d={`${path} L${X(points.length - 1)},${pad.t + ih} L${X(0)},${pad.t + ih} Z`} fill="url(#tl-fill)" />}
        <path d={path} fill="none" stroke="#1691D0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={p.key}>
            <circle cx={X(i)} cy={y(p.value)} r={hover === i ? 6 : 4} fill="#1691D0" stroke="#fff" strokeWidth="2" />
            <text x={X(i)} y={height - 8} fontSize="11" textAnchor="middle" fill="var(--ink-3)">{p.label}</text>
          </g>
        ))}
        {hp && <line x1={X(hover)} x2={X(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgba(23,34,74,.25)" />}
      </svg>
      {hp && (
        <div className="tip" style={{ position: 'absolute', left: X(hover), top: y(hp.value) }}>
          <b className="num">{fmtPct(hp.value)}</b> · {hp.label}<br /><span className="num">{hp.count}</span> جولة
        </div>
      )}
    </div>
  );
}

export function SignaturePad({ value, onChange }) {
  const ref = useRef(null);
  const drawing = useRef(false);
  useEffect(() => {
    const c = ref.current; const r = c.getBoundingClientRect();
    c.width = r.width * 2; c.height = r.height * 2;
    const ctx = c.getContext('2d'); ctx.scale(2, 2); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#17224A';
    if (value) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, r.width, r.height); img.src = value; }
  }, []); // eslint-disable-line
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e) => { drawing.current = true; ref.current.setPointerCapture(e.pointerId); const ctx = ref.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(...pos(e)); };
  const move = (e) => { if (!drawing.current) return; const ctx = ref.current.getContext('2d'); ctx.lineTo(...pos(e)); ctx.stroke(); };
  const up = () => { if (!drawing.current) return; drawing.current = false; onChange(ref.current.toDataURL('image/png')); };
  const clearPad = () => { const c = ref.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); onChange(null); };
  return (
    <div>
      <canvas ref={ref} className="sigpad" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="btn-row" style={{ marginTop: 6, justifyContent: 'space-between' }}>
        <span className="hint">وقّع داخل المربع</span>
        <button type="button" className="btn ghost sm" onClick={clearPad}><L.RotateCcw />مسح</button>
      </div>
    </div>
  );
}
