export function allItems(template) {
  return (template?.sections || []).flatMap((s) => s.items.map((it) => ({ ...it, sectionId: s.id, sectionTitle: s.title, sectionTitleEn: s.titleEn })));
}

/** Compliance = compliant ÷ (compliant + non-compliant). N/A is excluded. */
export function computeScore(template, answers = {}) {
  const items = allItems(template);
  let yes = 0, no = 0, na = 0, criticalNo = 0;
  for (const it of items) {
    const v = answers[it.id]?.v;
    if (v === 'yes') yes++;
    else if (v === 'no') { no++; if (it.critical) criticalNo++; }
    else if (v === 'na') na++;
  }
  const total = items.length, answered = yes + no + na, applicable = yes + no;
  return { yes, no, na, total, answered, criticalNo, pct: applicable ? Math.round((yes / applicable) * 1000) / 10 : null };
}

export function sectionScore(section, answers = {}) {
  let yes = 0, no = 0;
  for (const it of section.items) { const v = answers[it.id]?.v; if (v === 'yes') yes++; else if (v === 'no') no++; }
  return yes + no ? Math.round((yes / (yes + no)) * 1000) / 10 : null;
}

export function band(pct, settings) {
  if (pct == null) return 'na';
  const good = settings?.thresholdGood ?? 90, warn = settings?.thresholdWarn ?? 75;
  return pct >= good ? 'good' : pct >= warn ? 'warn' : 'bad';
}
export const BAND_LABEL = { good: 'ممتاز', warn: 'يحتاج تحسين', bad: 'غير مقبول', na: 'غير محسوب' };
export const BAND_LABEL_EN = { good: 'Compliant', warn: 'Needs improvement', bad: 'Non-compliant', na: 'N/A' };
export const BAND_COLOR = { good: '#0E9F76', warn: '#D08A12', bad: '#D9434F', na: '#7C88A6' };
export const fmtPct = (p) => (p == null ? '—' : `${Number.isInteger(p) ? p : p.toFixed(1)}%`);
