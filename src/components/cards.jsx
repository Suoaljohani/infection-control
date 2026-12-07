import { ChevronLeft, CalendarDays, UserRound, Building2 } from 'lucide-react';
import { Icon } from './ui.jsx';
import { band, fmtPct } from '../lib/score.js';
import { fmtShort } from '../lib/utils.js';

export function TemplateCard({ t, onClick, count }) {
  const n = t.sections.reduce((a, s) => a + s.items.length, 0);
  return (
    <button className="glass hover tcard" style={{ '--c': t.color }} onClick={onClick}>
      <span className="ti"><Icon name={t.icon} /></span>
      <ChevronLeft className="go" />
      <h3>{t.title}</h3>
      <div className="en">{t.titleEn}</div>
      <div className="meta">
        <span className="tag"><span className="num">{n}</span> بند</span>
        {t.ref && <span className="tag code">{t.ref}</span>}
        {count ? <span className="tag good"><span className="num">{count}</span> جولة</span> : null}
      </div>
    </button>
  );
}

export function RoundRow({ r, settings }) {
  const b = band(r.score?.pct, settings);
  return (
    <a className="glass hover rrow" href={`#/round/${r.id}`} style={{ '--c': r.template.color }}>
      <span className="ri"><Icon name={r.template.icon} /></span>
      <span className="rt">
        <b>{r.template.title}</b>
        <span>
          <span><Building2 size={12} style={{ verticalAlign: -1 }} /> {r.departmentName}</span>
          <span><CalendarDays size={12} style={{ verticalAlign: -1 }} /> <span className="num">{fmtShort(r.date)}</span></span>
          <span><UserRound size={12} style={{ verticalAlign: -1 }} /> {r.auditorName}</span>
        </span>
      </span>
      {r.status === 'draft'
        ? <span className="score-chip draft">مسودة · <span className="num">{r.score?.answered || 0}/{r.score?.total || 0}</span></span>
        : <span className={`score-chip ${b}`}><span className="num">{fmtPct(r.score?.pct)}</span></span>}
    </a>
  );
}
