// Public, read-only policies page opened from the department QR code. No account, no other app pages.
import { useEffect, useState } from 'react';
import { Eye, Library, ShieldAlert, Loader2 } from 'lucide-react';
import { PolicyCard, PolicyDetail, FileViewer, usePolicyFilter } from '../components/policy.jsx';
import { downloadPolicyFile } from '../lib/policies.js';
import mark from '../assets/mark.svg';

export default function PublicPolicies({ token, dep }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (location.protocol === 'file:') { setErr('هذا الرابط يعمل على الموقع المستضاف فقط.'); return; }
    fetch(`api/public/policies?k=${encodeURIComponent(token)}`)
      .then(async (r) => { const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error || 'تعذر تحميل السياسات'); setData(j); })
      .catch((e) => setErr(e.message === 'Failed to fetch' ? 'لا يوجد اتصال بالإنترنت' : e.message));
  }, [token]);

  if (err) return <Shell><div className="glass empty"><ShieldAlert /><b>تعذر فتح دليل السياسات</b>{err}</div></Shell>;
  if (!data) return <Shell><div className="glass empty"><Loader2 className="spin" /><b>جارٍ التحميل…</b></div></Shell>;
  return <Library_ data={data} token={token} dep={dep} />;
}

function Shell({ children, settings }) {
  return (
    <div className="pub">
      <header className="glass strong pubhead">
        <img src={mark} alt="" />
        <div><b>دليل السياسات والإجراءات</b><small>{settings ? `${settings.deptAr} · ${settings.hospitalAr}` : 'مكافحة العدوى'}</small></div>
        <span className="ro"><Eye size={14} />للاطلاع فقط</span>
      </header>
      {children}
    </div>
  );
}

function Library_({ data, token, dep }) {
  const { policies, departments, settings } = data;
  const known = departments.some((d) => d.id === dep) ? dep : '';
  const { list, bar, dep: curDep } = usePolicyFilter(policies, departments, known);
  const [view, setView] = useState(null);
  const [file, setFile] = useState(null);
  const depName = departments.find((d) => d.id === curDep)?.name;
  return (
    <Shell settings={settings}>
      <div className="pubintro">
        <h1>{depName ? `سياسات ${depName}` : 'السياسات المعتمدة'}</h1>
        <p><span className="num">{list.length}</span> سياسة{depName ? ' تخص هذا القسم أو جميع الأقسام' : ''}. اضغط على السياسة لعرض تفاصيلها وملفها.</p>
      </div>
      {policies.length ? bar : null}
      {list.length ? <div className="pgrid">{list.map((p) => <PolicyCard key={p.id} p={p} departments={departments} onClick={() => setView(p)} />)}</div>
        : <div className="glass empty"><Library /><b>{policies.length ? 'لا توجد نتائج' : 'لم تُضف سياسات بعد'}</b>{policies.length ? 'جرّب كلمة بحث أو قسماً آخر.' : ''}</div>}
      <footer className="pubfoot">{settings.hospitalAr} · {settings.hospitalEn}</footer>
      {view && <PolicyDetail p={view} departments={departments} onClose={() => setView(null)} onOpen={setFile} />}
      {file && <FileViewer p={file} load={(onProgress) => downloadPolicyFile(file, { key: token, onProgress })} onClose={() => setFile(null)} />}
    </Shell>
  );
}
