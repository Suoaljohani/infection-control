import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';
import Report from '../components/Report.jsx';
import { downloadBlob, safeName } from './utils.js';

const A4 = { w: 210, h: 297, m: 10, footer: 7 };

async function mountReport(round, settings) {
  const stage = document.createElement('div');
  stage.className = 'render-stage';
  document.body.appendChild(stage);
  const root = createRoot(stage);
  flushSync(() => root.render(createElement(Report, { round, settings })));
  await document.fonts.ready;
  await Promise.all([...stage.querySelectorAll('img')].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
  return { stage, el: stage.firstChild, cleanup: () => { root.unmount(); stage.remove(); } };
}

/** Choose page cuts on element boundaries so no row is split across pages. */
function pageCuts(el, pageH) {
  const top = el.getBoundingClientRect().top;
  const bottoms = [...el.querySelectorAll('[data-b]')].map((n) => n.getBoundingClientRect().bottom - top).sort((a, b) => a - b);
  const total = el.scrollHeight;
  const cuts = [0];
  let start = 0;
  while (total - start > pageH) {
    const limit = start + pageH;
    let best = null;
    for (const b of bottoms) { if (b > start + 40 && b <= limit) best = b; }
    start = best ?? limit;
    cuts.push(start);
  }
  cuts.push(total);
  return cuts;
}

export async function exportRoundPdf(round, settings) {
  const { el, cleanup } = await mountReport(round, settings);
  try {
    const scale = 2;
    const cw = A4.w - A4.m * 2, ch = A4.h - A4.m * 2 - A4.footer;
    const pxPerMm = el.offsetWidth / cw;
    const pageH = Math.floor(ch * pxPerMm);
    const cuts = pageCuts(el, pageH);
    const canvas = await toCanvas(el, { pixelRatio: scale, backgroundColor: '#ffffff', cacheBust: false });

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const pages = cuts.length - 1;
    for (let i = 0; i < pages; i++) {
      const y0 = Math.round(cuts[i] * scale), y1 = Math.round(cuts[i + 1] * scale);
      const slice = document.createElement('canvas');
      slice.width = canvas.width; slice.height = Math.max(1, y1 - y0);
      const ctx = slice.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, y0, canvas.width, y1 - y0, 0, 0, canvas.width, y1 - y0);
      if (i) pdf.addPage();
      pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', A4.m, A4.m, cw, (y1 - y0) / scale / pxPerMm, undefined, 'FAST');
      pdf.setFontSize(8); pdf.setTextColor(131, 144, 173);
      pdf.text(`${settings.hospitalEn} - IPC Round Report`, A4.m, A4.h - A4.m + 2);
      pdf.text(`Page ${i + 1} of ${pages}`, A4.w - A4.m, A4.h - A4.m + 2, { align: 'right' });
    }
    pdf.setProperties({ title: `IPC Round - ${round.template.titleEn} - ${round.date}`, author: round.auditorName, subject: settings.hospitalEn });
    downloadBlob(pdf.output('blob'), `${safeName(`جولة_${round.template.title}_${round.departmentName}_${round.date}`)}.pdf`);
  } finally { cleanup(); }
}

/** Vector print (browser "Save as PDF"): renders the same report into #print-root. */
export function printRound(round, settings) {
  const host = document.getElementById('print-root');
  const root = createRoot(host);
  flushSync(() => root.render(createElement(Report, { round, settings })));
  const done = () => { root.unmount(); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  document.fonts.ready.then(() => setTimeout(() => window.print(), 150));
}
