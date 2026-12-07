import { useMemo } from 'react';
import { ClipboardCheck, Gauge, AlertTriangle, FilePen, Plus, ArrowLeft } from 'lucide-react';
import { useStore, go } from '../lib/store.jsx';
import { TemplateCard, RoundRow } from '../components/cards.jsx';
import { fmtDate, fmtHijri, monthKey } from '../lib/utils.js';
import { fmtPct, band } from '../lib/score.js';
import scene from '../assets/bg-scene.jpg';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'صباح الخير' : 'مساء الخير';
}

export default function Home() {
  const { user, rounds, templates, settings } = useStore();
  const now = new Date();
  const mk = monthKey(now);
  const done = rounds.filter((r) => r.status === 'completed');
  const drafts = rounds.filter((r) => r.status === 'draft' && r.auditorId === user.id);
  const month = done.filter((r) => monthKey(r.date) === mk);
  const avg = month.length ? month.reduce((a, r) => a + (r.score.pct ?? 0), 0) / month.length : null;
  const ncMonth = month.reduce((a, r) => a + r.score.no, 0);
  const critMonth = month.reduce((a, r) => a + (r.score.criticalNo || 0), 0);

  const usage = useMemo(() => {
    const m = {}; done.forEach((r) => { m[r.templateId] = (m[r.templateId] || 0) + 1; }); return m;
  }, [done]);
  const quick = useMemo(() => templates.filter((t) => t.active)
    .sort((a, b) => (usage[b.id] || 0) - (usage[a.id] || 0) || a.order - b.order).slice(0, 8), [templates, usage]);

  const b = band(avg, settings);
  return (
    <div className="page">
      <section className="glass strong hero">
        <div className="t">
          <span className="eyebrow">{settings.deptAr} · {settings.hospitalAr}</span>
          <h1>{greeting()}، {user.name}</h1>
          <p>ابدأ جولة تدقيق جديدة، أو أكمل مسوداتك، وتابع مؤشرات الامتثال لمعايير الوقاية من العدوى ومكافحتها.</p>
          <div className="btn-row">
            <button className="btn primary" onClick={() => go('/new')}><Plus />بدء جولة جديدة</button>
            <button className="btn" onClick={() => go('/reports')}>عرض التقارير</button>
          </div>
          <div className="dates" style={{ marginTop: 14 }}><span>{fmtDate(now)}</span><span>{fmtHijri(now)}</span></div>
        </div>
        <div className="scene" aria-hidden="true"><img src={scene} alt="" /></div>
      </section>

      <div className="kpis">
        <div className="glass kpi">
          <div className="l"><span className="ic" style={{ background: 'rgba(43,170,226,.14)', color: 'var(--blue)' }}><ClipboardCheck /></span>جولات هذا الشهر</div>
          <div className="v num">{month.length}</div>
          <div className="s">من أصل <span className="num">{done.length}</span> جولة مكتملة</div>
        </div>
        <div className="glass kpi">
          <div className="l"><span className="ic" style={{ background: `var(--${b === 'na' ? 'na' : b}-bg)`, color: `var(--${b === 'na' ? 'na' : b})` }}><Gauge /></span>متوسط الامتثال</div>
          <div className="v num">{fmtPct(avg == null ? null : Math.round(avg * 10) / 10)}</div>
          <div className="s">الهدف ≥ <span className="num">{settings.thresholdGood}%</span></div>
        </div>
        <div className="glass kpi">
          <div className="l"><span className="ic" style={{ background: 'var(--bad-bg)', color: 'var(--bad)' }}><AlertTriangle /></span>ملاحظات عدم المطابقة</div>
          <div className="v num">{ncMonth}</div>
          <div className="s">منها <span className="num">{critMonth}</span> بنود حرجة</div>
        </div>
        <div className="glass kpi">
          <div className="l"><span className="ic" style={{ background: 'rgba(158,204,59,.18)', color: '#6E9A16' }}><FilePen /></span>مسوداتي</div>
          <div className="v num">{drafts.length}</div>
          <div className="s">جولات لم تُستكمل بعد</div>
        </div>
      </div>

      {drafts.length > 0 && <>
        <h2 className="sec">أكمل مسوداتك</h2>
        <div className="rlist">{drafts.slice(0, 4).map((r) => <RoundRow key={r.id} r={r} settings={settings} />)}</div>
      </>}

      <h2 className="sec">ابدأ بسرعة <small>القوائم الأكثر استخداماً</small>
        <a href="#/new" className="btn ghost sm" style={{ marginInlineStart: 'auto' }}>كل القوائم<ArrowLeft /></a>
      </h2>
      <div className="cards">{quick.map((t) => <TemplateCard key={t.id} t={t} count={usage[t.id]} onClick={() => go(`/new?t=${t.id}`)} />)}</div>

      <h2 className="sec">آخر الجولات
        <a href="#/history" className="btn ghost sm" style={{ marginInlineStart: 'auto' }}>السجل الكامل<ArrowLeft /></a>
      </h2>
      {done.length ? <div className="rlist">{done.slice(0, 6).map((r) => <RoundRow key={r.id} r={r} settings={settings} />)}</div>
        : <div className="glass empty"><ClipboardCheck /><b>لا توجد جولات مكتملة بعد</b>ابدأ أول جولة من الزر أعلاه.</div>}
    </div>
  );
}
