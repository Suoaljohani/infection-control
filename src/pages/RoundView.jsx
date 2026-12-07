import { useState } from 'react';
import { FileDown, FileSpreadsheet, Printer, Trash2, PencilLine, ArrowRight, AlertTriangle, Copy, Loader2 } from 'lucide-react';
import { useStore, go } from '../lib/store.jsx';
import { Icon, Ring, useToast, useConfirm } from '../components/ui.jsx';
import { allItems, band, BAND_COLOR, BAND_LABEL, fmtPct, sectionScore } from '../lib/score.js';
import { fmtDate, fmtHijri, fmtTime, newId, todayISO } from '../lib/utils.js';
import { exportRoundPdf, printRound } from '../lib/exportPdf.js';
import { exportRoundExcel } from '../lib/exportExcel.js';

export default function RoundView({ round: r }) {
  const { settings, isAdmin, user, saveRound, deleteRound } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState('');
  const t = r.template, s = r.score;
  const b = band(s.pct, settings);
  const ncs = allItems(t).filter((it) => r.answers[it.id]?.v === 'no');
  const mine = r.auditorId === user.id;

  const run = async (k, fn) => {
    setBusy(k);
    try { await fn(); toast(k === 'pdf' ? 'تم إنشاء ملف PDF' : 'تم إنشاء ملف Excel'); }
    catch (e) { console.error(e); toast('تعذر إنشاء الملف', 'bad'); }
    finally { setBusy(''); }
  };
  const reopen = async () => {
    if (await confirm({ title: 'إعادة فتح الجولة للتعديل؟', text: 'ستعود الجولة إلى حالة "مسودة" حتى يتم اعتمادها مجدداً.', ok: 'إعادة الفتح' })) {
      await saveRound({ ...r, status: 'draft' }); go(`/round/${r.id}`);
    }
  };
  const repeat = async () => {
    const nr = await saveRound({ ...r, id: newId('r'), status: 'draft', date: todayISO(), answers: {}, notes: '', signature: null, unitHead: '', auditorId: user.id, auditorName: user.name, startedAt: new Date().toISOString(), completedAt: null, score: { ...s, yes: 0, no: 0, na: 0, answered: 0, criticalNo: 0, pct: null } });
    toast('بدأت جولة متابعة لنفس القسم'); go(`/round/${nr.id}`);
  };
  const remove = async () => {
    if (await confirm({ title: 'حذف الجولة نهائياً؟', text: 'لا يمكن التراجع عن هذا الإجراء.', ok: 'حذف', danger: true })) { await deleteRound(r.id); toast('تم حذف الجولة'); go('/history'); }
  };

  return (
    <div className="page" style={{ '--c': t.color }}>
      <div className="ph">
        <button className="btn ghost icon" onClick={() => history.length > 1 ? history.back() : go('/history')} aria-label="رجوع"><ArrowRight /></button>
        <span className="ticon"><Icon name={t.icon} /></span>
        <div className="t">
          <span className="eyebrow">تقرير جولة · <span className="en">{t.ref}</span></span>
          <h1 style={{ fontSize: 24 }}>{t.title}</h1>
          <p>{r.departmentName} · {fmtDate(r.date)} ({fmtHijri(r.date)}) · {r.auditorName}</p>
        </div>
      </div>

      <div className="glass strong pad" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        <button className="btn primary" disabled={!!busy} onClick={() => run('pdf', () => exportRoundPdf(r, settings))}>{busy === 'pdf' ? <Loader2 className="spin" /> : <FileDown />}تحميل PDF</button>
        <button className="btn good" disabled={!!busy} onClick={() => run('xlsx', () => exportRoundExcel(r, settings))}>{busy === 'xlsx' ? <Loader2 className="spin" /> : <FileSpreadsheet />}تحميل Excel</button>
        <button className="btn" onClick={() => printRound(r, settings)}><Printer />طباعة</button>
        <span style={{ flex: 1 }} />
        <button className="btn sm" onClick={repeat} title="جولة جديدة لنفس القائمة والقسم"><Copy />جولة متابعة</button>
        {(isAdmin || mine) && <button className="btn sm" onClick={reopen}><PencilLine />تعديل</button>}
        {isAdmin && <button className="btn danger sm" onClick={remove}><Trash2 />حذف</button>}
      </div>

      <div className="split">
        <div className="glass pad" style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <Ring value={s.pct} size={132} stroke={11} color={BAND_COLOR[b]} label={BAND_LABEL[b]} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="statgrid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="stat"><b className="num" style={{ color: 'var(--good)' }}>{s.yes}</b><span>مطابق</span></div>
              <div className="stat"><b className="num" style={{ color: 'var(--bad)' }}>{s.no}</b><span>غير مطابق</span></div>
              <div className="stat"><b className="num" style={{ color: 'var(--na)' }}>{s.na}</b><span>لا ينطبق</span></div>
            </div>
            {s.criticalNo > 0 && <div className="pill bad" style={{ marginTop: 10 }}><AlertTriangle /><span className="num">{s.criticalNo}</span> بند حرج غير مطابق</div>}
            <p className="hint" style={{ margin: '10px 0 0' }}>اكتملت {r.completedAt ? `${fmtDate(r.completedAt)} · ${fmtTime(r.completedAt)}` : ''}{r.unitHead ? ` · المسؤول: ${r.unitHead}` : ''}</p>
          </div>
        </div>
        <div className="glass pad">
          <b style={{ display: 'block', marginBottom: 12, color: 'var(--navy)' }}>الامتثال حسب المحور</b>
          <div className="bars">
            {t.sections.map((sec) => {
              const p = sectionScore(sec, r.answers);
              return (
                <div className="bar" key={sec.id} style={{ gridTemplateColumns: 'minmax(90px, 160px) 1fr 52px' }}>
                  <span className="bl" title={sec.title}>{sec.title}</span>
                  <span className="bt"><i style={{ width: `${Math.max(1.5, p ?? 0)}%`, background: BAND_COLOR[band(p, settings)] }} /></span>
                  <span className="bv num">{fmtPct(p)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <h2 className="sec">ملاحظات عدم المطابقة <small>({ncs.length})</small></h2>
      {ncs.length ? (
        <div className="glass" style={{ padding: 6 }}>
          {ncs.map((it) => {
            const a = r.answers[it.id];
            return (
              <div className="item st-no" key={it.id}>
                <div className="item-top">
                  <div className="item-tx">
                    <p><b>{it.text}</b></p>
                    <div className="item-tags"><span className="tag code">{it.code}</span>{it.critical && <span className="tag crit"><AlertTriangle size={11} />حرج</span>}</div>
                    {a.note && <p style={{ marginTop: 8, color: 'var(--ink-2)' }}>{a.note}</p>}
                    {(a.action || a.owner) && <p className="hint" style={{ marginTop: 4 }}>{a.action && <>الإجراء: {a.action}</>}{a.owner && <> · المسؤول: {a.owner}</>}</p>}
                    {a.photos?.length > 0 && <div className="photos" style={{ marginTop: 8 }}>{a.photos.map((p, i) => <a className="photo" key={i} href={p} target="_blank" rel="noreferrer"><img src={p} alt="" /></a>)}</div>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : <div className="glass empty" style={{ padding: 24 }}><b style={{ color: 'var(--good)' }}>لا توجد ملاحظات — امتثال كامل ✓</b></div>}

      {r.notes && <><h2 className="sec">الملاحظات العامة</h2><div className="glass pad" style={{ whiteSpace: 'pre-wrap' }}>{r.notes}</div></>}

      <h2 className="sec">جميع البنود</h2>
      {t.sections.map((sec) => (
        <div className="glass" key={sec.id} style={{ marginBottom: 12, padding: '6px 4px' }}>
          <div className="section-h"><h3>{sec.title}</h3></div>
          <div className="tbl-wrap">
            <table className="tbl">
              <tbody>
                {sec.items.map((it) => {
                  const v = r.answers[it.id]?.v;
                  return (
                    <tr key={it.id}>
                      <td>{it.text}{it.critical && <span className="tag crit" style={{ marginInlineStart: 6 }}>حرج</span>}</td>
                      <td style={{ width: 70 }}><span className="tag code">{it.code}</span></td>
                      <td style={{ width: 110 }}>{v === 'yes' ? <span className="pill good">مطابق</span> : v === 'no' ? <span className="pill bad">غير مطابق</span> : v === 'na' ? <span className="pill na">لا ينطبق</span> : <span className="hint">لم يُقيّم</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
