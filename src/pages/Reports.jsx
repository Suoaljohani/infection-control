import { useMemo, useState } from 'react';
import { FileSpreadsheet, ClipboardCheck, Gauge, AlertTriangle, Building2, Loader2 } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { Bars, TrendLine, useToast } from '../components/ui.jsx';
import { FilterBar } from './History.jsx';
import { applyFilters, PERIODS } from '../lib/filters.js';
import { allItems, band, fmtPct } from '../lib/score.js';
import { fmtMonth, monthKey } from '../lib/utils.js';
import { exportRegisterExcel } from '../lib/exportExcel.js';

const avg = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : null);

export default function Reports() {
  const { rounds, settings } = useStore();
  const toast = useToast();
  const [f, setF] = useState({ q: '', period: '6m', dep: '', tpl: '', status: 'completed', auditor: '' });
  const [busy, setBusy] = useState(false);
  const done = useMemo(() => applyFilters(rounds, f).filter((r) => r.status === 'completed' && r.score.pct != null), [rounds, f]);

  const data = useMemo(() => {
    const byMonth = new Map(), byDep = new Map(), byTpl = new Map(), items = new Map();
    done.forEach((r) => {
      const mk = monthKey(r.date);
      (byMonth.get(mk) || byMonth.set(mk, []).get(mk)).push(r.score.pct);
      const dk = r.departmentId || r.departmentName;
      const d = byDep.get(dk) || { label: r.departmentName, v: [] }; d.v.push(r.score.pct); byDep.set(dk, d);
      const tk = r.templateId;
      const t = byTpl.get(tk) || { label: r.template.title, v: [] }; t.v.push(r.score.pct); byTpl.set(tk, t);
      allItems(r.template).forEach((it) => {
        if (r.answers[it.id]?.v !== 'no') return;
        const k = `${r.templateId}|${it.id}`;
        const x = items.get(k) || { it, tpl: r.template.title, n: 0, deps: new Set() };
        x.n++; x.deps.add(r.departmentName); items.set(k, x);
      });
    });
    const trend = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({ key: k, label: fmtMonth(`${k}-01`), value: avg(v), count: v.length }));
    const rows = (m) => [...m.entries()].map(([k, g]) => ({ key: k, label: g.label, value: avg(g.v), sub: `${g.v.length} جولة` })).sort((a, b) => a.value - b.value);
    return { trend, deps: rows(byDep), tpls: rows(byTpl), top: [...items.values()].sort((a, b) => b.n - a.n).slice(0, 12) };
  }, [done]);

  const overall = avg(done.map((r) => r.score.pct));
  const nc = done.reduce((a, r) => a + r.score.no, 0);
  const crit = done.reduce((a, r) => a + (r.score.criticalNo || 0), 0);
  const below = data.deps.filter((d) => band(d.value, settings) !== 'good').length;
  const b = band(overall, settings);

  const exportAll = async () => {
    setBusy(true);
    try { await exportRegisterExcel(done, settings, `تقرير ${PERIODS.find((p) => p.id === f.period)?.ar} · ${done.length} جولة`); toast('تم إنشاء ملف Excel'); }
    catch (e) { console.error(e); toast('تعذر إنشاء الملف', 'bad'); } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <div className="ph">
        <div className="t"><span className="eyebrow">التحليلات</span><h1>تقارير الامتثال</h1><p>مؤشرات مجمعة من الجولات المكتملة حسب الفترة والقسم وقائمة التدقيق.</p></div>
        <button className="btn good" onClick={exportAll} disabled={!done.length || busy}>{busy ? <Loader2 className="spin" /> : <FileSpreadsheet />}تصدير التقرير Excel</button>
      </div>
      <FilterBar f={f} setF={setF} withStatus={false} />

      <div className="kpis" style={{ marginTop: 0 }}>
        <div className="glass kpi"><div className="l"><span className="ic" style={{ background: 'rgba(43,170,226,.14)', color: 'var(--blue)' }}><ClipboardCheck /></span>الجولات المكتملة</div><div className="v num">{done.length}</div></div>
        <div className="glass kpi"><div className="l"><span className="ic" style={{ background: `var(--${b}-bg)`, color: `var(--${b})` }}><Gauge /></span>متوسط الامتثال</div><div className="v num">{fmtPct(overall)}</div><div className="s">الهدف ≥ <span className="num">{settings.thresholdGood}%</span></div></div>
        <div className="glass kpi"><div className="l"><span className="ic" style={{ background: 'var(--bad-bg)', color: 'var(--bad)' }}><AlertTriangle /></span>عدم المطابقة</div><div className="v num">{nc}</div><div className="s"><span className="num">{crit}</span> حرجة</div></div>
        <div className="glass kpi"><div className="l"><span className="ic" style={{ background: 'var(--warn-bg)', color: 'var(--warn)' }}><Building2 /></span>أقسام دون الهدف</div><div className="v num">{below}</div><div className="s">من <span className="num">{data.deps.length}</span> قسم</div></div>
      </div>

      <h2 className="sec">اتجاه الامتثال الشهري</h2>
      <div className="glass pad">
        <TrendLine points={data.trend} settings={settings} />
        <div className="legend-note"><span><i />خط الهدف {settings.thresholdGood}%</span><span>متوسط نسبة الامتثال لجولات كل شهر</span></div>
      </div>

      <div className="split" style={{ marginTop: 16 }}>
        <div className="glass pad"><b style={{ display: 'block', marginBottom: 14, color: 'var(--navy)' }}>الامتثال حسب القسم</b>
          <Bars rows={data.deps} settings={settings} threshold={settings.thresholdGood} /></div>
        <div className="glass pad"><b style={{ display: 'block', marginBottom: 14, color: 'var(--navy)' }}>الامتثال حسب قائمة التدقيق</b>
          <Bars rows={data.tpls} settings={settings} threshold={settings.thresholdGood} /></div>
      </div>
      <div className="legend-note"><span><i />الخط المتقطع = الهدف {settings.thresholdGood}%</span>
        <span className="pill good" style={{ height: 22 }}>≥ {settings.thresholdGood}% ممتاز</span>
        <span className="pill warn" style={{ height: 22 }}>≥ {settings.thresholdWarn}% يحتاج تحسين</span>
        <span className="pill bad" style={{ height: 22 }}>&lt; {settings.thresholdWarn}% غير مقبول</span></div>

      <h2 className="sec">البنود الأكثر تكراراً في عدم المطابقة</h2>
      <div className="glass" style={{ padding: 6 }}>
        {data.top.length ? (
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>#</th><th>البند</th><th>القائمة</th><th>الرمز</th><th>التكرار</th><th>الأقسام</th></tr></thead>
            <tbody>{data.top.map((x, i) => (
              <tr key={i}><td className="num">{i + 1}</td><td>{x.it.text}{x.it.critical && <span className="tag crit" style={{ marginInlineStart: 6 }}>حرج</span>}</td>
                <td className="hint">{x.tpl}</td><td><span className="tag code">{x.it.code}</span></td><td><b className="num">{x.n}</b></td><td className="hint">{[...x.deps].join('، ')}</td></tr>
            ))}</tbody>
          </table></div>
        ) : <div className="empty" style={{ padding: 24 }}>لا توجد ملاحظات عدم مطابقة في هذه الفترة</div>}
      </div>
    </div>
  );
}
