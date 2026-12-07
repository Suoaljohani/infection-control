import { allItems, band, BAND_LABEL, sectionScore } from './score.js';
import { downloadBlob, safeName, svgToPng, fmtShort, fmtHijri } from './utils.js';
import { SOURCE, CATEGORIES } from '../data/checklists.js';
import logoUrl from '../assets/logo.svg';

const C = { navy: 'FF283A83', blue: 'FF1691D0', sky: 'FFEAF6FD', line: 'FFDCE6F1', good: 'FF0E9F76', goodBg: 'FFE7F6F1', bad: 'FFD9434F', badBg: 'FFFCEBEC', warn: 'FFD08A12', warnBg: 'FFFDF3E2', na: 'FF6B7794', naBg: 'FFEFF1F6', grey: 'FF8390AD' };
const FONT = 'Arial';
const RES = { yes: ['مطابق', C.good, C.goodBg], no: ['غير مطابق', C.bad, C.badBg], na: ['لا ينطبق', C.na, C.naBg] };
const BANDC = { good: [C.good, C.goodBg], warn: [C.warn, C.warnBg], bad: [C.bad, C.badBg], na: [C.na, C.naBg] };
const border = { top: { style: 'thin', color: { argb: C.line } }, bottom: { style: 'thin', color: { argb: C.line } }, left: { style: 'thin', color: { argb: C.line } }, right: { style: 'thin', color: { argb: C.line } } };

async function workbook() {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Alhadithah IPC Rounds'; wb.created = new Date();
  let logo = null;
  try { const png = await svgToPng(logoUrl, 420); logo = { id: wb.addImage({ base64: png.dataUrl, extension: 'png' }), ...png }; } catch { /* logo optional */ }
  return { wb, logo };
}

function sheet(wb, name, widths) {
  const ws = wb.addWorksheet(name, { views: [{ rightToLeft: true, showGridLines: false }], pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .4, right: .4, top: .5, bottom: .5, header: .2, footer: .2 } } });
  ws.columns = widths.map((w) => ({ width: w }));
  ws.properties.defaultRowHeight = 20;
  return ws;
}

function banner(ws, logo, settings, title, subtitle, span) {
  const last = String.fromCharCode(64 + span);
  ws.getRow(1).height = 30; ws.getRow(2).height = 22; ws.getRow(3).height = 20; ws.getRow(4).height = 12;
  ws.mergeCells(`A1:${last}1`); ws.mergeCells(`A2:${last}2`); ws.mergeCells(`A3:${last}3`);
  const t = ws.getCell('A1'); t.value = title; t.font = { name: FONT, size: 16, bold: true, color: { argb: C.navy } }; t.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
  const s = ws.getCell('A2'); s.value = subtitle; s.font = { name: FONT, size: 11, color: { argb: C.blue }, bold: true }; s.alignment = { horizontal: 'right', indent: 1 };
  const h = ws.getCell('A3'); h.value = `${settings.hospitalAr} · ${settings.deptAr} · ${settings.hospitalEn}`; h.font = { name: FONT, size: 9.5, color: { argb: C.grey } }; h.alignment = { horizontal: 'right', indent: 1 };
  for (let r = 1; r <= 3; r++) for (let c = 1; c <= span; c++) ws.getRow(r).getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.sky } };
  if (logo) ws.addImage(logo.id, { tl: { col: span - 1 + 0.25, row: 0.12 }, ext: { width: 74, height: Math.round(74 * logo.height / logo.width) }, editAs: 'absolute' });
}

function headerRow(ws, values) {
  const row = ws.addRow(values);
  row.height = 24;
  row.eachCell((c) => {
    c.font = { name: FONT, bold: true, color: { argb: 'FFFFFFFF' }, size: 10.5 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.navy } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.border = border;
  });
  return row;
}

function bodyRow(ws, values, { wrap = [], center = [] } = {}) {
  const row = ws.addRow(values);
  row.eachCell({ includeEmpty: true }, (c, i) => {
    c.font = { name: FONT, size: 10, color: { argb: 'FF17224A' } };
    c.alignment = { vertical: 'top', horizontal: center.includes(i) ? 'center' : 'right', wrapText: wrap.includes(i) };
    c.border = border;
  });
  return row;
}

const paint = (cell, [fg, bg]) => { cell.font = { ...cell.font, bold: true, color: { argb: fg } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }; };
const estHeight = (text, width) => Math.max(20, Math.ceil(String(text || '').length / (width * 1.1)) * 15 + 6);

/** One round → workbook with "Report" + "Corrective actions" sheets. */
export async function exportRoundExcel(round, settings) {
  const { wb, logo } = await workbook();
  const t = round.template, s = round.score;
  const ws = sheet(wb, 'التقرير', [6, 11, 58, 44, 13, 34]);
  banner(ws, logo, settings, 'تقرير جولة مكافحة العدوى', `${t.title} — ${t.titleEn}`, 6);

  const meta = [
    ['القسم / الوحدة', round.departmentName, 'تاريخ الجولة', `${fmtShort(round.date)}  (${fmtHijri(round.date)})`],
    ['المدقق', round.auditorName, 'المسؤول بالقسم', round.unitHead || '—'],
    ['المرجع', `${t.ref || ''} · ${SOURCE.ar}`, 'رقم التقرير', round.id.slice(-8).toUpperCase()],
  ];
  meta.forEach(([a, b, c, d]) => {
    const row = ws.addRow(['', a, b, '', c, d]);
    ws.mergeCells(`C${row.number}:D${row.number}`);
    [2, 5].forEach((i) => { const x = row.getCell(i); x.font = { name: FONT, size: 9.5, color: { argb: C.grey }, bold: true }; x.alignment = { horizontal: 'right', vertical: 'middle' }; });
    [3, 6].forEach((i) => { const x = row.getCell(i); x.font = { name: FONT, size: 10.5, bold: true }; x.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true }; });
    row.height = 22;
  });
  ws.addRow([]);

  const b = band(s.pct, settings);
  const sr = ws.addRow(['', 'نسبة الامتثال', s.pct == null ? '—' : s.pct / 100, `${BAND_LABEL[b]}`, 'مطابق / غير مطابق / لا ينطبق', `${s.yes} / ${s.no} / ${s.na}  (الإجمالي ${s.total})`]);
  sr.height = 30;
  sr.getCell(3).numFmt = '0.0%'; sr.getCell(3).font = { name: FONT, size: 18, bold: true, color: { argb: BANDC[b][0] } };
  sr.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
  paint(sr.getCell(4), BANDC[b]); sr.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
  [2, 5].forEach((i) => { sr.getCell(i).font = { name: FONT, size: 9.5, bold: true, color: { argb: C.grey } }; sr.getCell(i).alignment = { horizontal: 'right', vertical: 'middle' }; });
  sr.getCell(6).font = { name: FONT, size: 11, bold: true }; sr.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
  if (s.criticalNo) { const cr = ws.addRow(['', 'بنود حرجة غير مطابقة', s.criticalNo]); paint(cr.getCell(3), [C.bad, C.badBg]); cr.getCell(3).alignment = { horizontal: 'center' }; cr.getCell(2).font = { name: FONT, bold: true, color: { argb: C.bad } }; }
  ws.addRow([]);

  headerRow(ws, ['#', 'الرمز', 'البند', 'Item (English)', 'النتيجة', 'ملاحظات / الإجراء التصحيحي']);
  const headRowNo = ws.lastRow.number;
  let n = 0;
  t.sections.forEach((sec) => {
    const p = sectionScore(sec, round.answers);
    const sh = ws.addRow(['', '', `${sec.title}`, sec.titleEn || '', p == null ? '—' : p / 100, '']);
    sh.eachCell({ includeEmpty: true }, (c) => { c.font = { name: FONT, bold: true, color: { argb: C.navy }, size: 10.5 }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4EEF8' } }; c.border = border; c.alignment = { horizontal: 'right', vertical: 'middle' }; });
    sh.getCell(5).numFmt = '0%'; sh.getCell(5).alignment = { horizontal: 'center' };
    sec.items.forEach((it) => {
      n++;
      const a = round.answers[it.id] || {};
      const [label, fg, bg] = RES[a.v] || ['لم يُقيّم', C.grey, 'FFF6F7FA'];
      const notes = [a.note, a.action && `الإجراء: ${a.action}`, a.owner && `المسؤول: ${a.owner}`, a.photos?.length && `مرفق ${a.photos.length} صورة`].filter(Boolean).join('\n');
      const row = bodyRow(ws, [n, it.code, it.text + (it.critical ? '  ⚠ حرج' : ''), it.textEn || '', label, notes], { wrap: [3, 4, 6], center: [1, 2, 5] });
      paint(row.getCell(5), [fg, bg]); row.getCell(5).alignment = { horizontal: 'center', vertical: 'top' };
      row.getCell(4).alignment = { horizontal: 'left', vertical: 'top', wrapText: true }; row.getCell(4).font = { name: FONT, size: 9, color: { argb: C.grey } };
      row.height = Math.max(estHeight(it.text, 58), estHeight(it.textEn, 44), estHeight(notes, 34));
    });
  });
  ws.autoFilter = { from: { row: headRowNo, column: 1 }, to: { row: ws.lastRow.number, column: 6 } };
  ws.views = [{ rightToLeft: true, showGridLines: false, state: 'frozen', ySplit: headRowNo }];

  if (round.notes) {
    ws.addRow([]);
    const nr = ws.addRow(['', 'ملاحظات عامة', round.notes]); ws.mergeCells(`C${nr.number}:F${nr.number}`);
    nr.getCell(2).font = { name: FONT, bold: true, color: { argb: C.navy } }; nr.getCell(3).alignment = { wrapText: true, vertical: 'top', horizontal: 'right' };
    nr.height = estHeight(round.notes, 140);
  }
  const fr = ws.addRow([]); fr.height = 8;
  const src = ws.addRow(['', `المصدر: ${SOURCE.ar}`]); ws.mergeCells(`B${src.number}:F${src.number}`); src.getCell(2).font = { name: FONT, size: 8.5, color: { argb: C.grey } };

  // Corrective-action plan sheet
  const ca = sheet(wb, 'خطة الإجراءات التصحيحية', [6, 11, 52, 36, 32, 20, 14, 14]);
  banner(ca, logo, settings, 'خطة الإجراءات التصحيحية', `${t.title} · ${round.departmentName} · ${fmtShort(round.date)}`, 8);
  ca.addRow([]);
  headerRow(ca, ['#', 'الرمز', 'البند غير المطابق', 'الملاحظة', 'الإجراء التصحيحي', 'المسؤول', 'تاريخ الإنجاز', 'الحالة']);
  let k = 0;
  allItems(t).filter((it) => round.answers[it.id]?.v === 'no').forEach((it) => {
    const a = round.answers[it.id];
    const row = bodyRow(ca, [++k, it.code, it.text + (it.critical ? '  ⚠ حرج' : ''), a.note || '', a.action || '', a.owner || '', '', 'مفتوح'], { wrap: [3, 4, 5], center: [1, 2, 7, 8] });
    row.height = Math.max(estHeight(it.text, 52), estHeight(a.note, 36), estHeight(a.action, 32));
    if (it.critical) paint(row.getCell(3), [C.bad, C.badBg]);
  });
  if (!k) bodyRow(ca, ['', '', 'لا توجد ملاحظات عدم مطابقة في هذه الجولة ✓']);
  ca.views = [{ rightToLeft: true, showGridLines: false }];

  const buf = await wb.xlsx.writeBuffer();
  downloadBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${safeName(`جولة_${t.title}_${round.departmentName}_${round.date}`)}.xlsx`);
}

/** Many rounds → register + per-department + per-checklist + all non-compliances. */
export async function exportRegisterExcel(rounds, settings, label = '') {
  const { wb, logo } = await workbook();
  const done = rounds.filter((r) => r.status === 'completed').sort((a, b) => a.date.localeCompare(b.date));
  const catName = (id) => CATEGORIES.find((c) => c.id === id)?.ar || '';

  const ws = sheet(wb, 'سجل الجولات', [6, 13, 34, 18, 24, 20, 11, 9, 9, 9, 9, 15, 30]);
  banner(ws, logo, settings, 'سجل جولات مكافحة العدوى', label || `عدد الجولات: ${done.length}`, 13);
  ws.addRow([]);
  headerRow(ws, ['#', 'التاريخ', 'قائمة التدقيق', 'الفئة', 'القسم', 'المدقق', 'الامتثال', 'مطابق', 'غير مطابق', 'لا ينطبق', 'حرج', 'التقييم', 'ملاحظات عامة']);
  const h0 = ws.lastRow.number;
  done.forEach((r, i) => {
    const b = band(r.score.pct, settings);
    const row = bodyRow(ws, [i + 1, fmtShort(r.date), r.template.title, catName(r.template.category), r.departmentName, r.auditorName, r.score.pct == null ? null : r.score.pct / 100, r.score.yes, r.score.no, r.score.na, r.score.criticalNo || 0, BAND_LABEL[b], r.notes || ''], { wrap: [3, 13], center: [1, 2, 7, 8, 9, 10, 11, 12] });
    row.getCell(7).numFmt = '0.0%'; paint(row.getCell(7), BANDC[b]); paint(row.getCell(12), BANDC[b]);
    if (r.score.criticalNo) paint(row.getCell(11), [C.bad, C.badBg]);
  });
  if (done.length) {
    ws.autoFilter = { from: { row: h0, column: 1 }, to: { row: ws.lastRow.number, column: 13 } };
    const tr = ws.addRow(['', '', 'المتوسط / الإجمالي', '', '', '', { formula: `AVERAGE(G${h0 + 1}:G${h0 + done.length})` }, { formula: `SUM(H${h0 + 1}:H${h0 + done.length})` }, { formula: `SUM(I${h0 + 1}:I${h0 + done.length})` }, { formula: `SUM(J${h0 + 1}:J${h0 + done.length})` }, { formula: `SUM(K${h0 + 1}:K${h0 + done.length})` }]);
    tr.eachCell({ includeEmpty: true }, (c) => { c.font = { name: FONT, bold: true, color: { argb: C.navy } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE4EEF8' } }; c.border = border; c.alignment = { horizontal: 'center' }; });
    tr.getCell(7).numFmt = '0.0%';
  }
  ws.views = [{ rightToLeft: true, showGridLines: false, state: 'frozen', ySplit: h0 }];

  const group = (keyFn, nameFn) => {
    const m = new Map();
    done.forEach((r) => { const k = keyFn(r); const g = m.get(k) || { name: nameFn(r), n: 0, sum: 0, no: 0, crit: 0 }; g.n++; g.sum += r.score.pct ?? 0; g.no += r.score.no; g.crit += r.score.criticalNo || 0; m.set(k, g); });
    return [...m.values()].map((g) => ({ ...g, avg: g.sum / g.n })).sort((a, b) => b.avg - a.avg);
  };
  const summary = (title, rows) => {
    const s = sheet(wb, title, [6, 40, 14, 16, 18, 16, 16]);
    banner(s, logo, settings, title, label || '', 7);
    s.addRow([]);
    headerRow(s, ['#', 'البند', 'عدد الجولات', 'متوسط الامتثال', 'ملاحظات عدم مطابقة', 'بنود حرجة', 'التقييم']);
    rows.forEach((g, i) => {
      const b = band(g.avg, settings);
      const row = bodyRow(s, [i + 1, g.name, g.n, g.avg / 100, g.no, g.crit, BAND_LABEL[b]], { center: [1, 3, 4, 5, 6, 7] });
      row.getCell(4).numFmt = '0.0%'; paint(row.getCell(4), BANDC[b]); paint(row.getCell(7), BANDC[b]);
    });
  };
  summary('حسب القسم', group((r) => r.departmentId || r.departmentName, (r) => r.departmentName));
  summary('حسب قائمة التدقيق', group((r) => r.templateId, (r) => r.template.title));

  const nc = sheet(wb, 'ملاحظات عدم المطابقة', [6, 13, 22, 28, 11, 48, 32, 32, 18]);
  banner(nc, logo, settings, 'جميع ملاحظات عدم المطابقة', label || '', 9);
  nc.addRow([]);
  headerRow(nc, ['#', 'التاريخ', 'القسم', 'قائمة التدقيق', 'الرمز', 'البند', 'الملاحظة', 'الإجراء التصحيحي', 'المسؤول']);
  const n0 = nc.lastRow.number;
  let k = 0;
  done.forEach((r) => allItems(r.template).forEach((it) => {
    const a = r.answers[it.id];
    if (a?.v !== 'no') return;
    const row = bodyRow(nc, [++k, fmtShort(r.date), r.departmentName, r.template.title, it.code, it.text + (it.critical ? '  ⚠ حرج' : ''), a.note || '', a.action || '', a.owner || ''], { wrap: [4, 6, 7, 8], center: [1, 2, 5] });
    row.height = Math.max(estHeight(it.text, 48), estHeight(a.note, 32), estHeight(a.action, 32));
    if (it.critical) paint(row.getCell(6), [C.bad, C.badBg]);
  }));
  if (k) nc.autoFilter = { from: { row: n0, column: 1 }, to: { row: nc.lastRow.number, column: 9 } };
  nc.views = [{ rightToLeft: true, showGridLines: false, state: 'frozen', ySplit: n0 }];

  const buf = await wb.xlsx.writeBuffer();
  downloadBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${safeName(`سجل_جولات_مكافحة_العدوى_${new Date().toISOString().slice(0, 10)}`)}.xlsx`);
}
