import { useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, ArrowRight, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { useStore, go } from '../lib/store.jsx';
import { Icon, ICONS, SWATCHES, Switch, useToast, useConfirm } from '../components/ui.jsx';
import { CATEGORIES } from '../data/checklists.js';
import { newId } from '../lib/utils.js';

const blankItem = () => ({ id: newId('i'), code: '', text: '', textEn: '', critical: false });
const blankSection = () => ({ id: newId('s'), title: 'محور جديد', titleEn: '', items: [blankItem()] });
const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const a = [...arr]; [a[i], a[j]] = [a[j], a[i]]; return a; };

export default function TemplateEditor({ id }) {
  const { templates, saveTemplate } = useStore();
  const toast = useToast(); const confirm = useConfirm();
  const existing = templates.find((t) => t.id === id);
  const [t, setT] = useState(() => existing ? structuredClone(existing) : {
    id: newId('t'), category: 'key', icon: 'ClipboardCheck', color: '#1691D0', ref: '', title: '', titleEn: '', desc: '',
    active: true, builtin: false, version: 0, sections: [blankSection()],
  });
  const [open, setOpen] = useState(() => new Set(t.sections.map((s) => s.id)));
  const [dirty, setDirty] = useState(false);
  const up = (patch) => { setT((x) => ({ ...x, ...patch })); setDirty(true); };
  const upSec = (si, patch) => up({ sections: t.sections.map((s, i) => (i === si ? { ...s, ...patch } : s)) });
  const upItem = (si, ii, patch) => upSec(si, { items: t.sections[si].items.map((it, i) => (i === ii ? { ...it, ...patch } : it)) });
  const count = t.sections.reduce((a, s) => a + s.items.length, 0);
  const valid = t.title.trim() && t.sections.length && t.sections.every((s) => s.title.trim() && s.items.length && s.items.every((it) => it.text.trim()));

  const save = async () => {
    const clean = { ...t, title: t.title.trim(), version: (existing?.version || 0) + 1,
      sections: t.sections.map((s) => ({ ...s, items: s.items.map((it) => ({ ...it, text: it.text.trim(), textEn: it.textEn.trim(), code: it.code.trim() })) })) };
    await saveTemplate(clean); setDirty(false); toast('تم حفظ القائمة'); go('/admin/checklists');
  };
  const back = async () => { if (!dirty || await confirm({ title: 'تجاهل التعديلات؟', text: 'لديك تعديلات غير محفوظة.', ok: 'تجاهل', danger: true })) go('/admin/checklists'); };
  const toggle = (sid) => setOpen((o) => { const n = new Set(o); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });

  return (
    <div className="page" style={{ '--c': t.color }}>
      <div className="ph">
        <button className="btn ghost icon" onClick={back} aria-label="رجوع"><ArrowRight /></button>
        <span className="ticon"><Icon name={t.icon} /></span>
        <div className="t"><span className="eyebrow">{existing ? `تعديل · إصدار ${existing.version || 1}` : 'قائمة جديدة'}</span><h1 style={{ fontSize: 24 }}>{t.title || 'قائمة تدقيق بدون عنوان'}</h1>
          <p><span className="num">{t.sections.length}</span> محاور · <span className="num">{count}</span> بند · التعديلات لا تؤثر على الجولات السابقة</p></div>
        <button className="btn primary" disabled={!valid} onClick={save}><Save />حفظ القائمة</button>
      </div>

      <div className="split" style={{ marginBottom: 18 }}>
        <div className="glass pad" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div className="grid2">
            <label className="field"><span>عنوان القائمة</span><input className="input" value={t.title} onChange={(e) => up({ title: e.target.value })} /></label>
            <label className="field"><span>Title (English)</span><input className="input en" value={t.titleEn} onChange={(e) => up({ titleEn: e.target.value })} /></label>
            <label className="field"><span>الفئة</span><select className="select" value={t.category} onChange={(e) => up({ category: e.target.value })}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.ar}</option>)}</select></label>
            <label className="field"><span>رمز المرجع (مثال: B-1)</span><input className="input en" style={{ textAlign: 'right' }} value={t.ref} onChange={(e) => up({ ref: e.target.value })} /></label>
          </div>
          <label className="field"><span>وصف مختصر</span><textarea className="textarea" rows={2} value={t.desc} onChange={(e) => up({ desc: e.target.value })} /></label>
        </div>
        <div className="glass pad" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div className="field"><span>اللون</span><div className="swatches">{SWATCHES.map((c) => <button key={c} className={`swatch ${t.color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => up({ color: c })} aria-label={c} />)}</div></div>
          <div className="field"><span>الأيقونة</span><div className="iconpick">{ICONS.map((n) => <button key={n} className={t.icon === n ? 'on' : ''} onClick={() => up({ icon: n })} aria-label={n}><Icon name={n} /></button>)}</div></div>
        </div>
      </div>

      {t.sections.map((s, si) => (
        <section className="glass section" key={s.id} style={{ padding: 14 }}>
          <div className="btn-row" style={{ marginBottom: open.has(s.id) ? 12 : 0 }}>
            <span className="item-n num">{si + 1}</span>
            <input className="input" style={{ flex: 2, minWidth: 160, fontWeight: 700 }} value={s.title} onChange={(e) => upSec(si, { title: e.target.value })} placeholder="عنوان المحور" />
            <input className="input en" style={{ flex: 1.4, minWidth: 140 }} value={s.titleEn || ''} onChange={(e) => upSec(si, { titleEn: e.target.value })} placeholder="Section title (EN)" />
            <span className="hint num">{s.items.length} بند</span>
            <button className="btn ghost sm icon" onClick={() => up({ sections: move(t.sections, si, -1) })} title="أعلى"><ArrowUp /></button>
            <button className="btn ghost sm icon" onClick={() => up({ sections: move(t.sections, si, 1) })} title="أسفل"><ArrowDown /></button>
            <button className="btn ghost sm icon danger" onClick={async () => { if (await confirm({ title: 'حذف المحور؟', text: `سيتم حذف "${s.title}" وجميع بنوده.`, ok: 'حذف', danger: true })) up({ sections: t.sections.filter((_, i) => i !== si) }); }} title="حذف المحور"><Trash2 /></button>
            <button className="btn ghost sm icon" onClick={() => toggle(s.id)} aria-label="طي">{open.has(s.id) ? <ChevronUp /> : <ChevronDown />}</button>
          </div>
          {open.has(s.id) && <>
            {s.items.map((it, ii) => (
              <div className="edit-item" key={it.id}>
                <span className="item-n num">{ii + 1}</span>
                <div style={{ display: 'grid', gap: 8 }}>
                  <textarea className="textarea" rows={2} style={{ minHeight: 56 }} value={it.text} onChange={(e) => upItem(si, ii, { text: e.target.value })} placeholder="نص البند بالعربية" />
                  <div className="btn-row">
                    <input className="input en" style={{ flex: 1, minWidth: 180, height: 38 }} value={it.textEn} onChange={(e) => upItem(si, ii, { textEn: e.target.value })} placeholder="Item text (English, optional)" />
                    <input className="input en" style={{ width: 100, height: 38 }} value={it.code} onChange={(e) => upItem(si, ii, { code: e.target.value })} placeholder="Code" aria-label="رمز المعيار" />
                    <label className="btn-row" style={{ gap: 6, fontSize: 13, color: it.critical ? 'var(--bad)' : 'var(--ink-2)' }}><Switch on={it.critical} onChange={(v) => upItem(si, ii, { critical: v })} label="بند حرج" /><AlertTriangle size={14} />حرج</label>
                  </div>
                </div>
                <div className="ctrl">
                  <button className="btn ghost sm icon" onClick={() => upSec(si, { items: move(s.items, ii, -1) })} title="أعلى"><ArrowUp /></button>
                  <button className="btn ghost sm icon" onClick={() => upSec(si, { items: move(s.items, ii, 1) })} title="أسفل"><ArrowDown /></button>
                  <button className="btn ghost sm icon danger" onClick={() => upSec(si, { items: s.items.filter((_, i) => i !== ii) })} title="حذف البند"><Trash2 /></button>
                </div>
              </div>
            ))}
            <button className="btn sm" style={{ marginTop: 10 }} onClick={() => upSec(si, { items: [...s.items, blankItem()] })}><Plus />إضافة بند</button>
          </>}
        </section>
      ))}
      <div className="btn-row">
        <button className="btn" onClick={() => { const s = blankSection(); up({ sections: [...t.sections, s] }); setOpen((o) => new Set(o).add(s.id)); }}><Plus />إضافة محور</button>
        <span style={{ flex: 1 }} />
        {!valid && <span className="hint">أكمل العنوان ونصوص جميع البنود للحفظ</span>}
        <button className="btn primary" disabled={!valid} onClick={save}><Save />حفظ القائمة</button>
      </div>
    </div>
  );
}
