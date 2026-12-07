import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X, Minus, Camera, Save, Flag, Trash2, CheckCheck, MessageSquarePlus, ArrowRight, Languages, AlertTriangle } from 'lucide-react';
import { useStore, go } from '../lib/store.jsx';
import { Icon, Ring, Modal, SignaturePad, useToast, useConfirm } from '../components/ui.jsx';
import { computeScore, sectionScore, band, BAND_COLOR, fmtPct } from '../lib/score.js';
import { compressImage, fmtDate } from '../lib/utils.js';

export default function Runner({ round }) {
  const { saveRound, deleteRound, settings, user, isAdmin } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const [r, setR] = useState(round);
  const [showEn, setShowEn] = useState(settings.showEnglish);
  const [finishing, setFinishing] = useState(false);
  const [saved, setSaved] = useState(true);
  const t = r.template;
  const score = useMemo(() => computeScore(t, r.answers), [t, r.answers]);
  const canEdit = r.auditorId === user.id || isAdmin;

  // debounced autosave
  const timer = useRef();
  const pending = useRef(false);
  const latest = useRef(r); latest.current = r;
  // flush a pending autosave if the user navigates away mid-debounce
  useEffect(() => () => {
    clearTimeout(timer.current);
    if (pending.current) saveRound({ ...latest.current, score: computeScore(t, latest.current.answers) });
  }, []); // eslint-disable-line
  const persist = (next) => {
    setSaved(false); pending.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      pending.current = false;
      await saveRound({ ...latest.current, score: computeScore(t, latest.current.answers) }); setSaved(true);
    }, 500);
    return next;
  };
  const patchAnswer = (id, patch) => setR((prev) => persist({ ...prev, answers: { ...prev.answers, [id]: { ...(prev.answers[id] || {}), ...patch } } }));
  const setValue = (id, v) => patchAnswer(id, { v: r.answers[id]?.v === v ? undefined : v });

  const markSection = (s) => setR((prev) => {
    const a = { ...prev.answers };
    s.items.forEach((it) => { if (!a[it.id]?.v) a[it.id] = { ...(a[it.id] || {}), v: 'yes' }; });
    return persist({ ...prev, answers: a });
  });

  const saveNow = async () => { clearTimeout(timer.current); pending.current = false; await saveRound({ ...r, score }); setSaved(true); toast('تم حفظ المسودة'); };
  const discard = async () => {
    if (await confirm({ title: 'حذف المسودة؟', text: 'سيتم حذف هذه الجولة وكل إجاباتها نهائياً.', ok: 'حذف', danger: true })) {
      clearTimeout(timer.current); pending.current = false; await deleteRound(r.id); toast('تم حذف المسودة'); go('/');
    }
  };

  if (!canEdit) return <div className="page"><div className="glass empty"><b>هذه المسودة تخص مدققاً آخر</b></div></div>;

  let n = 0;
  const b = band(score.pct, settings);
  const pctDone = score.total ? (score.answered / score.total) * 100 : 0;
  return (
    <div className="page" style={{ '--c': t.color }}>
      <div className="glass strong runhead">
        <button className="btn ghost icon sm" onClick={() => go('/')} aria-label="رجوع"><ArrowRight /></button>
        <span className="ri"><Icon name={t.icon} /></span>
        <div className="t">
          <b>{t.title}</b>
          <span>{r.departmentName} · <span className="num">{fmtDate(r.date)}</span><i className={`saved ${saved ? '' : 'busy'}`} title={saved ? 'محفوظ تلقائياً' : 'جارٍ الحفظ…'} /></span>
        </div>
        <span className="hint num cnt" style={{ whiteSpace: 'nowrap' }}>{score.answered}/{score.total}</span>
        <Ring value={score.pct} color={BAND_COLOR[b]} label="امتثال" />
        <div className="progress"><i style={{ width: `${pctDone}%` }} /></div>
      </div>

      <div className="secnav">
        {t.sections.map((s) => {
          const done = s.items.filter((it) => r.answers[it.id]?.v).length;
          return <a key={s.id} href={`#/round/${r.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth' }); }}
            className={`chip ${done === s.items.length ? 'on' : ''}`}>{s.title} <span className="c num">{done}/{s.items.length}</span></a>;
        })}
        <button className={`chip ${showEn ? 'on' : ''}`} onClick={() => setShowEn(!showEn)}><Languages size={14} />EN</button>
      </div>

      {t.sections.map((s) => {
        const sp = sectionScore(s, r.answers);
        const pending = s.items.some((it) => !r.answers[it.id]?.v);
        return (
          <section key={s.id} id={s.id} className="glass section">
            <div className="section-h">
              <h3>{s.title}{showEn && s.titleEn && <small className="en" style={{ textAlign: 'right' }}>{s.titleEn}</small>}</h3>
              {sp != null && <span className={`tag ${band(sp, settings)}`}><span className="num">{fmtPct(sp)}</span></span>}
              {pending && <button className="btn ghost sm" onClick={() => markSection(s)} title="تعيين البنود غير المجابة كمطابقة"><CheckCheck />الباقي مطابق</button>}
            </div>
            {s.items.map((it) => {
              n++;
              const a = r.answers[it.id] || {};
              return <Item key={it.id} n={n} it={it} a={a} roundId={r.id} showEn={showEn} onValue={(v) => setValue(it.id, v)} onPatch={(p) => patchAnswer(it.id, p)} />;
            })}
          </section>
        );
      })}

      <div className="glass strong runfoot">
        <button className="btn danger sm" onClick={discard}><Trash2 />حذف</button>
        <span className="sp" />
        <button className="btn sm" onClick={saveNow}><Save />حفظ</button>
        <button className="btn primary" onClick={() => setFinishing(true)}><Flag />إنهاء الجولة</button>
      </div>

      {finishing && <FinishModal r={r} score={score} onClose={() => setFinishing(false)} onDone={async (extra) => {
        clearTimeout(timer.current); pending.current = false;
        const done = await saveRound({ ...r, ...extra, score, status: 'completed', completedAt: new Date().toISOString() });
        toast('اكتملت الجولة وحُفظ التقرير'); go(`/round/${done.id}`);
      }} />}
    </div>
  );
}

function Item({ n, it, a, roundId, showEn, onValue, onPatch }) {
  const toast = useToast();
  const { uploadPhoto } = useStore();
  const [noteOpen, setNoteOpen] = useState(!!a.note);
  const fileRef = useRef();
  const addPhotos = async (files) => {
    try {
      const room = 6 - (a.photos || []).length;
      const imgs = await Promise.all([...files].slice(0, Math.min(4, room)).map((f) => compressImage(f).then((d) => uploadPhoto(roundId, d))));
      onPatch({ photos: [...(a.photos || []), ...imgs].slice(0, 6) });
    } catch (e) { toast(e.status || e.offline ? e.message : 'تعذر قراءة الصورة', 'bad'); }
  };
  const isNo = a.v === 'no';
  return (
    <div className={`item ${isNo ? 'st-no' : ''}`}>
      <div className="item-top">
        <span className="item-n num">{n}</span>
        <div className="item-tx">
          <p>{it.text}</p>
          {showEn && it.textEn && <span className="en">{it.textEn}</span>}
          <div className="item-tags">
            {it.code && <span className="tag code">{it.code}</span>}
            {it.critical && <span className="tag crit"><AlertTriangle size={11} />بند حرج</span>}
            {!isNo && !noteOpen && <button className="tag" style={{ cursor: 'pointer' }} onClick={() => setNoteOpen(true)}><MessageSquarePlus size={11} />ملاحظة</button>}
          </div>
        </div>
      </div>
      <div className="seg" role="radiogroup" aria-label={it.text}>
        <button role="radio" aria-checked={a.v === 'yes'} className={`yes ${a.v === 'yes' ? 'on' : ''}`} onClick={() => onValue('yes')}><Check />مطابق</button>
        <button role="radio" aria-checked={a.v === 'no'} className={`no ${a.v === 'no' ? 'on' : ''}`} onClick={() => onValue('no')}><X />غير مطابق</button>
        <button role="radio" aria-checked={a.v === 'na'} className={`na ${a.v === 'na' ? 'on' : ''}`} onClick={() => onValue('na')}><Minus />لا ينطبق</button>
      </div>
      {isNo ? (
        <div className="nc">
          <textarea className="textarea" rows={2} placeholder="وصف الملاحظة (ما الذي شوهد؟)" value={a.note || ''} onChange={(e) => onPatch({ note: e.target.value })} />
          <div className="grid2">
            <input className="input" placeholder="الإجراء التصحيحي المطلوب" value={a.action || ''} onChange={(e) => onPatch({ action: e.target.value })} />
            <input className="input" placeholder="المسؤول عن التنفيذ" value={a.owner || ''} onChange={(e) => onPatch({ owner: e.target.value })} />
          </div>
          <div className="photos">
            {(a.photos || []).map((p, i) => (
              <div className="photo" key={i}><img src={p} alt={`صورة ${i + 1}`} />
                <button onClick={() => onPatch({ photos: a.photos.filter((_, j) => j !== i) })} aria-label="حذف الصورة"><X /></button></div>
            ))}
            {(a.photos || []).length < 6 && <label className="addphoto" title="إرفاق صورة"><Camera size={20} />
              <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} /></label>}
            <span className="hint">صور توثيقية (اختياري)</span>
          </div>
        </div>
      ) : noteOpen && (
        <div style={{ marginInlineStart: 38 }}>
          <input className="input" placeholder="ملاحظة" value={a.note || ''} onChange={(e) => onPatch({ note: e.target.value })} autoFocus />
        </div>
      )}
    </div>
  );
}

function FinishModal({ r, score, onClose, onDone }) {
  const { settings } = useStore();
  const [notes, setNotes] = useState(r.notes || '');
  const [unitHead, setUnitHead] = useState(r.unitHead || '');
  const [signature, setSignature] = useState(r.signature || null);
  const left = score.total - score.answered;
  const b = band(score.pct, settings);
  const sigMissing = settings.requireSignature && !signature;
  return (
    <Modal title="إنهاء الجولة" sub={`${r.template.title} · ${r.departmentName}`} onClose={onClose} footer={<>
      <button className="btn ghost" onClick={onClose}>متابعة التدقيق</button>
      <button className="btn good" disabled={score.answered === 0 || sigMissing} onClick={() => onDone({ notes, unitHead, signature })}><Check />اعتماد وحفظ التقرير</button>
    </>}>
      <div className="statgrid" style={{ marginBottom: 14 }}>
        <div className="stat"><b className="num" style={{ color: BAND_COLOR[b] }}>{fmtPct(score.pct)}</b><span>نسبة الامتثال</span></div>
        <div className="stat"><b className="num" style={{ color: 'var(--good)' }}>{score.yes}</b><span>مطابق</span></div>
        <div className="stat"><b className="num" style={{ color: 'var(--bad)' }}>{score.no}</b><span>غير مطابق</span></div>
        <div className="stat"><b className="num" style={{ color: 'var(--na)' }}>{score.na}</b><span>لا ينطبق</span></div>
      </div>
      {left > 0 && <div className="tag warn" style={{ height: 'auto', padding: '8px 12px', marginBottom: 12, display: 'flex', fontSize: 13 }}>
        <AlertTriangle size={15} /> يوجد <span className="num">{left}</span> بند بدون إجابة — لن تُحتسب في النسبة وستظهر "لم يُقيّم" في التقرير.</div>}
      {score.criticalNo > 0 && <div className="tag bad" style={{ height: 'auto', padding: '8px 12px', marginBottom: 12, display: 'flex', fontSize: 13 }}>
        <AlertTriangle size={15} /> <span className="num">{score.criticalNo}</span> بند حرج غير مطابق — يتطلب إجراءً فورياً.</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        <label className="field"><span>ملاحظات عامة وتوصيات</span><textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ملخص الجولة، نقاط القوة، التوصيات…" /></label>
        <label className="field"><span>اسم رئيس/ة القسم أو المسؤول المتواجد</span><input className="input" value={unitHead} onChange={(e) => setUnitHead(e.target.value)} /></label>
        <div className="field"><span>توقيع المسؤول {settings.requireSignature ? '(إلزامي)' : '(اختياري)'}</span><SignaturePad value={signature} onChange={setSignature} /></div>
      </div>
    </Modal>
  );
}
