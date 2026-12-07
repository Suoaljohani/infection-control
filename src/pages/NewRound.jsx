import { useMemo, useState } from 'react';
import { Search, Play } from 'lucide-react';
import { useStore, go } from '../lib/store.jsx';
import { CATEGORIES } from '../data/checklists.js';
import { TemplateCard } from '../components/cards.jsx';
import { Modal, Icon } from '../components/ui.jsx';
import { newId, todayISO } from '../lib/utils.js';
import { computeScore } from '../lib/score.js';

export default function NewRound({ preset }) {
  const { templates, rounds } = useStore();
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [pick, setPick] = useState(() => templates.find((t) => t.id === preset) || null);

  const active = templates.filter((t) => t.active).sort((a, b) => a.order - b.order);
  const list = useMemo(() => active.filter((t) => (cat === 'all' || t.category === cat) &&
    (!q || `${t.title} ${t.titleEn} ${t.ref}`.toLowerCase().includes(q.toLowerCase()))), [active, cat, q]);
  const usage = useMemo(() => { const m = {}; rounds.forEach((r) => { if (r.status === 'completed') m[r.templateId] = (m[r.templateId] || 0) + 1; }); return m; }, [rounds]);

  return (
    <div className="page">
      <div className="ph">
        <div className="t"><span className="eyebrow">الخطوة 1 من 2</span><h1>اختر قائمة التدقيق</h1>
          <p>القوائم مستمدة من الدليل الوطني لمدققي مكافحة العدوى – وزارة الصحة (الإصدار 6، 2025)، وكل بند مرتبط برمز المعيار.</p></div>
        <div className="search" style={{ width: 'min(320px, 100%)' }}><Search /><input className="input" placeholder="ابحث باسم القائمة أو الرمز…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className="chips" style={{ marginBottom: 18 }}>
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>الكل <span className="c num">{active.length}</span></button>
        {CATEGORIES.map((c) => {
          const n = active.filter((t) => t.category === c.id).length;
          return n ? <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.ar} <span className="c num">{n}</span></button> : null;
        })}
      </div>
      {list.length ? <div className="cards">{list.map((t) => <TemplateCard key={t.id} t={t} count={usage[t.id]} onClick={() => setPick(t)} />)}</div>
        : <div className="glass empty"><Search /><b>لا توجد نتائج</b>جرّب كلمة بحث أخرى.</div>}
      {pick && <StartModal t={pick} onClose={() => setPick(null)} />}
    </div>
  );
}

function StartModal({ t, onClose }) {
  const { departments, user, saveRound } = useStore();
  const deps = departments.filter((d) => d.active);
  const [dep, setDep] = useState(deps[0]?.id || '');
  const [date, setDate] = useState(todayISO());
  const [busy, setBusy] = useState(false);
  const n = t.sections.reduce((a, s) => a + s.items.length, 0);

  const start = async () => {
    setBusy(true);
    const d = deps.find((x) => x.id === dep);
    const snapshot = { id: t.id, title: t.title, titleEn: t.titleEn, ref: t.ref, icon: t.icon, color: t.color, category: t.category, version: t.version, source: t.source, sections: t.sections };
    const r = await saveRound({
      id: newId('r'), templateId: t.id, template: snapshot, departmentId: d?.id, departmentName: d?.name || '—', date,
      status: 'draft', auditorId: user.id, auditorName: user.name, startedAt: new Date().toISOString(),
      answers: {}, notes: '', unitHead: '', signature: null, score: computeScore(snapshot, {}),
    });
    go(`/round/${r.id}`);
  };
  return (
    <Modal title="بيانات الجولة" sub="الخطوة 2 من 2" onClose={onClose} footer={<>
      <button className="btn ghost" onClick={onClose}>إلغاء</button>
      <button className="btn primary" onClick={start} disabled={!dep || busy}><Play />ابدأ الجولة</button>
    </>}>
      <div className="glass" style={{ '--c': t.color, display: 'flex', gap: 14, alignItems: 'center', padding: 14, marginBottom: 16 }}>
        <span className="ticon"><Icon name={t.icon} /></span>
        <div style={{ flex: 1 }}><b style={{ display: 'block' }}>{t.title}</b><span className="hint">{t.titleEn} · <span className="num">{n}</span> بند · <span className="en">{t.ref}</span></span></div>
      </div>
      {t.desc && <p className="hint" style={{ marginTop: -4 }}>{t.desc}</p>}
      <div className="grid2">
        <label className="field"><span>القسم / الوحدة</span>
          <select className="select" value={dep} onChange={(e) => setDep(e.target.value)}>
            {deps.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <label className="field"><span>تاريخ الجولة</span><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      </div>
      <p className="hint" style={{ marginBottom: 0 }}>المدقق: {user.name}</p>
    </Modal>
  );
}
