import { useMemo, useState } from 'react';
import { Search, FileSpreadsheet, History as HistoryIcon, Loader2 } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { RoundRow } from '../components/cards.jsx';
import { useToast } from '../components/ui.jsx';
import { applyFilters, PERIODS } from '../lib/filters.js';
import { exportRegisterExcel } from '../lib/exportExcel.js';

export function FilterBar({ f, setF, withStatus = true }) {
  const { departments, templates, users } = useStore();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="glass filters">
      <div className="search"><Search /><input className="input" placeholder="بحث في الجولات…" value={f.q} onChange={set('q')} /></div>
      <select className="select" value={f.period} onChange={set('period')} aria-label="الفترة">{PERIODS.map((p) => <option key={p.id} value={p.id}>{p.ar}</option>)}</select>
      <select className="select" value={f.dep} onChange={set('dep')} aria-label="القسم"><option value="">كل الأقسام</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
      <select className="select" value={f.tpl} onChange={set('tpl')} aria-label="القائمة"><option value="">كل القوائم</option>{templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
      {withStatus
        ? <select className="select" value={f.status} onChange={set('status')} aria-label="الحالة"><option value="all">كل الحالات</option><option value="completed">مكتملة</option><option value="draft">مسودات</option></select>
        : <select className="select" value={f.auditor} onChange={set('auditor')} aria-label="المدقق"><option value="">كل المدققين</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>}
    </div>
  );
}

export default function History() {
  const { rounds, settings } = useStore();
  const toast = useToast();
  const [f, setF] = useState({ q: '', period: 'all', dep: '', tpl: '', status: 'all', auditor: '' });
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => applyFilters(rounds, f).sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAt || '').localeCompare(a.updatedAt || '')), [rounds, f]);
  const completed = list.filter((r) => r.status === 'completed');
  const exportAll = async () => {
    setBusy(true);
    try { await exportRegisterExcel(completed, settings, `${completed.length} جولة · ${PERIODS.find((p) => p.id === f.period)?.ar}`); toast('تم إنشاء ملف Excel'); }
    catch (e) { console.error(e); toast('تعذر إنشاء الملف', 'bad'); } finally { setBusy(false); }
  };
  return (
    <div className="page">
      <div className="ph">
        <div className="t"><span className="eyebrow">السجل</span><h1>سجل الجولات</h1><p><span className="num">{list.length}</span> جولة مطابقة للفلاتر · <span className="num">{completed.length}</span> مكتملة</p></div>
        <button className="btn good" onClick={exportAll} disabled={!completed.length || busy}>{busy ? <Loader2 className="spin" /> : <FileSpreadsheet />}تصدير السجل Excel</button>
      </div>
      <FilterBar f={f} setF={setF} />
      {list.length ? <div className="rlist">{list.map((r) => <RoundRow key={r.id} r={r} settings={settings} />)}</div>
        : <div className="glass empty"><HistoryIcon /><b>لا توجد جولات</b>غيّر الفلاتر أو ابدأ جولة جديدة.</div>}
    </div>
  );
}
