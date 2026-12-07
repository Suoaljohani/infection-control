import { allItems, band, BAND_COLOR, BAND_LABEL, BAND_LABEL_EN, fmtPct, sectionScore } from '../lib/score.js';
import { fmtDate, fmtHijri, fmtTime } from '../lib/utils.js';
import { SOURCE } from '../data/checklists.js';
import logo from '../assets/logo.svg';

const RES = {
  yes: { ar: 'مطابق', c: '#0E9F76', bg: '#E7F6F1' },
  no: { ar: 'غير مطابق', c: '#D9434F', bg: '#FCEBEC' },
  na: { ar: 'لا ينطبق', c: '#6B7794', bg: '#EFF1F6' },
  none: { ar: 'لم يُقيّم', c: '#A0A9C0', bg: '#F6F7FA' },
};

/** Printable A4 report. Every [data-b] element is a safe page-break boundary. */
export default function Report({ round: r, settings }) {
  const t = r.template;
  const s = r.score;
  const b = band(s.pct, settings);
  const items = allItems(t);
  const ncs = items.filter((it) => r.answers[it.id]?.v === 'no');
  let n = 0;
  return (
    <div className="rep" dir="rtl">
      <style>{CSS}</style>
      <div data-b className="rep-head">
        <img src={logo} alt="" className="rep-logo" />
        <div className="rep-ht">
          <div className="rep-kicker">{settings.deptAr} · Infection Prevention &amp; Control</div>
          <h1>تقرير جولة مكافحة العدوى</h1>
          <div className="rep-sub">{t.title} <span dir="ltr">— {t.titleEn}</span></div>
        </div>
        <div className="rep-no">
          <span>رقم التقرير</span>
          <b dir="ltr">{r.id.slice(-8).toUpperCase()}</b>
        </div>
      </div>

      <div data-b className="rep-meta">
        <div><span>القسم / الوحدة</span><b>{r.departmentName}</b></div>
        <div><span>تاريخ الجولة</span><b>{fmtDate(r.date)}</b><i>{fmtHijri(r.date)}</i></div>
        <div><span>المدقق</span><b>{r.auditorName}</b></div>
        <div><span>المرجع</span><b dir="ltr">{t.ref || '—'}</b><i>MOH GDIPC Auditors Guide v6</i></div>
      </div>

      <div data-b className="rep-score">
        <div className="rep-big" style={{ '--bc': BAND_COLOR[b] }}>
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#EDF1F7" strokeWidth="10" />
            <circle cx="60" cy="60" r="52" fill="none" stroke={BAND_COLOR[b]} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 52} strokeDashoffset={2 * Math.PI * 52 * (1 - (s.pct || 0) / 100)} transform="rotate(-90 60 60)" /></svg>
          <div><b dir="ltr">{fmtPct(s.pct)}</b><span>{BAND_LABEL[b]}</span><i dir="ltr">{BAND_LABEL_EN[b]}</i></div>
        </div>
        <div className="rep-counts">
          <div style={{ '--k': RES.yes.c }}><b>{s.yes}</b><span>مطابق</span></div>
          <div style={{ '--k': RES.no.c }}><b>{s.no}</b><span>غير مطابق</span></div>
          <div style={{ '--k': RES.na.c }}><b>{s.na}</b><span>لا ينطبق</span></div>
          <div style={{ '--k': '#283A83' }}><b>{s.total}</b><span>إجمالي البنود</span></div>
          {s.criticalNo > 0 && <div className="crit"><b>{s.criticalNo}</b><span>بنود حرجة غير مطابقة</span></div>}
        </div>
        <div className="rep-secs">
          {t.sections.map((sec) => {
            const p = sectionScore(sec, r.answers);
            return (
              <div key={sec.id} className="rep-secrow">
                <span>{sec.title}</span>
                <span className="rep-bar"><i style={{ width: `${p ?? 0}%`, background: BAND_COLOR[band(p, settings)] }} /></span>
                <b dir="ltr">{fmtPct(p)}</b>
              </div>
            );
          })}
        </div>
      </div>
      <div className="rep-legend" data-b>طريقة الحساب: نسبة الامتثال = عدد البنود المطابقة ÷ (المطابقة + غير المطابقة). البنود "لا ينطبق" لا تُحتسب. حدود التقييم: ممتاز ≥ {settings.thresholdGood}% · يحتاج تحسين ≥ {settings.thresholdWarn}% · غير مقبول &lt; {settings.thresholdWarn}%.</div>

      {ncs.length > 0 && <>
        <h2 data-b className="rep-h2"><span className="dot" style={{ background: RES.no.c }} />ملاحظات عدم المطابقة وخطة الإجراءات التصحيحية</h2>
        <table className="rep-tbl rep-nc">
          <thead><tr data-b><th style={{ width: 28 }}>#</th><th style={{ width: 58 }}>الرمز</th><th>البند والملاحظة</th><th style={{ width: 150 }}>الإجراء التصحيحي</th><th style={{ width: 90 }}>المسؤول</th></tr></thead>
          <tbody>
            {ncs.map((it, i) => {
              const a = r.answers[it.id];
              return (
                <tr key={it.id} data-b className="row">
                  <td>{i + 1}</td>
                  <td dir="ltr" className="code">{it.code}</td>
                  <td>
                    <b>{it.text}</b>{it.critical && <span className="crit-tag">حرج</span>}
                    {a.note && <div className="note">{a.note}</div>}
                    {a.photos?.length > 0 && <div className="pics">{a.photos.map((p, k) => <img key={k} src={p} alt="" />)}</div>}
                  </td>
                  <td>{a.action || '—'}</td>
                  <td>{a.owner || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </>}

      <h2 data-b className="rep-h2"><span className="dot" />تفاصيل بنود التدقيق</h2>
      {t.sections.map((sec) => (
        <table key={sec.id} className="rep-tbl">
          <thead>
            <tr data-b className="sec"><th colSpan={4}>{sec.title}{sec.titleEn && <span dir="ltr"> · {sec.titleEn}</span>}</th></tr>
          </thead>
          <tbody>
            {sec.items.map((it) => {
              n++;
              const a = r.answers[it.id] || {};
              const res = RES[a.v] || RES.none;
              return (
                <tr key={it.id} data-b className="row">
                  <td style={{ width: 26 }}>{n}</td>
                  <td>
                    {it.text}{it.critical && <span className="crit-tag">حرج</span>}
                    {settings.showEnglish && it.textEn && <div className="en" dir="ltr">{it.textEn}</div>}
                    {a.note && a.v !== 'no' && <div className="note">{a.note}</div>}
                  </td>
                  <td dir="ltr" className="code" style={{ width: 56 }}>{it.code}</td>
                  <td style={{ width: 78 }}><span className="res" style={{ color: res.c, background: res.bg }}>{res.ar}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ))}

      {r.notes && <div data-b className="rep-notes"><h3>الملاحظات العامة والتوصيات</h3><p>{r.notes}</p></div>}

      <div data-b className="rep-sign">
        <div><span>المدقق — مكافحة العدوى</span><b>{r.auditorName}</b><i>{r.completedAt ? `${fmtDate(r.completedAt)} · ${fmtTime(r.completedAt)}` : ''}</i></div>
        <div><span>رئيس/ة القسم أو المسؤول</span><b>{r.unitHead || '..............................'}</b>
          {r.signature ? <img src={r.signature} alt="توقيع" /> : <i>التوقيع: ..............................</i>}</div>
      </div>
      <div data-b className="rep-foot">
        <span>{settings.hospitalAr} · {settings.clusterAr}</span>
        <span dir="ltr">Source: {SOURCE.en}</span>
      </div>
    </div>
  );
}

const CSS = `
.rep { width: 794px; background: #fff; color: #17224A; font-family: 'Janna', Tahoma, sans-serif; font-size: 12px; line-height: 1.6; padding: 0 0 8px; }
.rep * { box-sizing: border-box; }
.rep-head { display: flex; align-items: center; gap: 18px; padding: 18px 22px; border-radius: 18px; background: linear-gradient(120deg, #EAF6FD, #F2FAF7); border: 1px solid #DDEBF5; }
.rep-logo { width: 92px; height: auto; }
.rep-ht { flex: 1; }
.rep-kicker { font-size: 11px; color: #1691D0; font-weight: 700; }
.rep-head h1 { margin: 2px 0 2px; font-size: 22px; color: #283A83; line-height: 1.3; }
.rep-sub { font-size: 13px; color: #4A5778; }
.rep-no { text-align: center; background: #fff; border-radius: 12px; padding: 8px 12px; border: 1px solid #E3ECF5; }
.rep-no span { display: block; font-size: 10px; color: #8390AD; }
.rep-no b { font-size: 13px; letter-spacing: .5px; font-family: ui-monospace, Menlo, monospace; }
.rep-meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0; }
.rep-meta div { border: 1px solid #E8EEF6; border-radius: 12px; padding: 8px 12px; }
.rep-meta span { display: block; font-size: 10px; color: #8390AD; }
.rep-meta b { display: block; font-size: 13px; }
.rep-meta i { display: block; font-style: normal; font-size: 10px; color: #8390AD; }
.rep-score { display: grid; grid-template-columns: 170px 150px 1fr; gap: 14px; align-items: center; border: 1px solid #E8EEF6; border-radius: 16px; padding: 14px; }
.rep-big { position: relative; width: 150px; height: 150px; }
.rep-big svg { width: 100%; height: 100%; }
.rep-big > div { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.rep-big b { font-size: 30px; color: var(--bc); line-height: 1.1; }
.rep-big span { font-size: 12px; font-weight: 700; color: var(--bc); }
.rep-big i { font-size: 9px; font-style: normal; color: #8390AD; }
.rep-counts { display: grid; gap: 6px; }
.rep-counts div { display: flex; align-items: center; gap: 8px; padding: 4px 10px; border-radius: 9px; background: #F7F9FC; border-inline-start: 3px solid var(--k); }
.rep-counts b { font-size: 16px; min-width: 24px; }
.rep-counts span { font-size: 11px; color: #4A5778; }
.rep-counts .crit { background: #FCEBEC; border-color: #D9434F; color: #D9434F; }
.rep-counts .crit span { color: #D9434F; font-weight: 700; }
.rep-secs { display: grid; gap: 7px; }
.rep-secrow { display: grid; grid-template-columns: 1fr 110px 44px; gap: 8px; align-items: center; font-size: 11.5px; }
.rep-secrow b { text-align: left; }
.rep-bar { height: 8px; border-radius: 5px; background: #EDF1F7; position: relative; overflow: hidden; }
.rep-bar i { position: absolute; inset-block: 0; right: 0; border-radius: 5px; }
.rep-legend { font-size: 10px; color: #8390AD; margin: 6px 4px 0; }
.rep-h2 { font-size: 14.5px; color: #283A83; margin: 18px 0 8px; display: flex; align-items: center; gap: 8px; }
.rep-h2 .dot { width: 8px; height: 8px; border-radius: 50%; background: #1691D0; }
.rep-tbl { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
.rep-tbl th { background: #F1F6FB; color: #4A5778; font-size: 11px; text-align: right; padding: 7px 8px; border-bottom: 1px solid #DCE6F1; }
.rep-tbl tr.sec th { background: #283A83; color: #fff; font-size: 12px; border-radius: 0; }
.rep-tbl tr.sec th span { opacity: .75; font-weight: 400; font-size: 10.5px; }
.rep-tbl td { padding: 7px 8px; border-bottom: 1px solid #EEF2F7; vertical-align: top; }
.rep-tbl .code { font-family: ui-monospace, Menlo, monospace; font-size: 10px; color: #4A5778; text-align: left; }
.rep-tbl .en { font-size: 10px; color: #8390AD; text-align: left; }
.rep-tbl .note { margin-top: 3px; font-size: 11px; color: #4A5778; background: #F7F9FC; padding: 3px 8px; border-radius: 6px; }
.rep-tbl.rep-nc td { background: #FFFBFB; }
.rep-tbl .pics { display: flex; gap: 5px; margin-top: 5px; }
.rep-tbl .pics img { width: 84px; height: 64px; object-fit: cover; border-radius: 6px; }
.res { display: inline-block; padding: 2px 8px; border-radius: 6px; font-weight: 700; font-size: 11px; white-space: nowrap; }
.crit-tag { display: inline-block; margin-inline-start: 6px; padding: 0 6px; border-radius: 5px; background: #FCEBEC; color: #D9434F; font-size: 9.5px; font-weight: 700; }
.rep-notes { border: 1px solid #E8EEF6; border-radius: 14px; padding: 10px 14px; margin-top: 12px; }
.rep-notes h3 { margin: 0 0 4px; font-size: 13px; color: #283A83; }
.rep-notes p { margin: 0; white-space: pre-wrap; }
.rep-sign { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 14px; }
.rep-sign div { border: 1px dashed #CFDAE8; border-radius: 14px; padding: 10px 14px; min-height: 92px; }
.rep-sign span { display: block; font-size: 10.5px; color: #8390AD; }
.rep-sign b { display: block; font-size: 13px; }
.rep-sign i { display: block; font-style: normal; font-size: 10.5px; color: #8390AD; margin-top: 6px; }
.rep-sign img { height: 54px; margin-top: 2px; }
.rep-foot { display: flex; justify-content: space-between; gap: 10px; font-size: 9.5px; color: #8390AD; margin-top: 12px; padding-top: 8px; border-top: 1px solid #EEF2F7; }
`;
