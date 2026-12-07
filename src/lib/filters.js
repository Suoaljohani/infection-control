export const PERIODS = [
  { id: 'month', ar: 'هذا الشهر' },
  { id: '3m', ar: 'آخر 3 أشهر' },
  { id: '6m', ar: 'آخر 6 أشهر' },
  { id: 'year', ar: 'هذه السنة' },
  { id: 'all', ar: 'كل الفترات' },
];

export function periodStart(id) {
  const n = new Date();
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  if (id === 'month') return iso(new Date(n.getFullYear(), n.getMonth(), 1));
  if (id === '3m') return iso(new Date(n.getFullYear(), n.getMonth() - 2, 1));
  if (id === '6m') return iso(new Date(n.getFullYear(), n.getMonth() - 5, 1));
  if (id === 'year') return iso(new Date(n.getFullYear(), 0, 1));
  return '0000-01-01';
}

export function applyFilters(rounds, f) {
  const from = periodStart(f.period || 'all');
  const q = (f.q || '').trim().toLowerCase();
  return rounds.filter((r) =>
    (!f.status || f.status === 'all' || r.status === f.status) &&
    (!f.dep || r.departmentId === f.dep) &&
    (!f.tpl || r.templateId === f.tpl) &&
    (!f.auditor || r.auditorId === f.auditor) &&
    r.date >= from &&
    (!q || `${r.template.title} ${r.template.titleEn} ${r.departmentName} ${r.auditorName} ${r.notes}`.toLowerCase().includes(q)));
}
