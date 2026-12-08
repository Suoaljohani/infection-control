import { useState } from 'react';
import { Eye, EyeOff, KeyRound, LogIn, ShieldCheck, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { useStore, go } from '../lib/store.jsx';
import { useToast } from '../components/ui.jsx';
import logo from '../assets/logo.svg';
import scene from '../assets/bg-scene.jpg';

export default function Login() {
  const { login, users, settings, mode } = useStore();
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState('');
  const firstRun = users.length === 1 && users[0].mustChange;

  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { if (!(await login(u, p, remember))) setErr('اسم المستخدم أو كلمة المرور غير صحيحة'); }
    catch (x) { setErr(x.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="auth">
      <section className="auth-form">
        <div className="glass strong card auth-card">
          <img className="logo" src={logo} alt={settings.hospitalAr} />
          <h1>نظام جولات مكافحة العدوى</h1>
          <p className="sub">{settings.deptAr}<span className="en">Infection Prevention &amp; Control Rounds</span></p>
          <form onSubmit={submit}>
            <label className="field"><span>اسم المستخدم</span>
              <input className="input en" style={{ textAlign: 'right' }} value={u} onChange={(e) => { setU(e.target.value); setErr(''); }} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
            </label>
            <label className="field"><span>كلمة المرور</span>
              <div style={{ position: 'relative' }}>
                <input className="input" type={show ? 'text' : 'password'} value={p} onChange={(e) => { setP(e.target.value); setErr(''); }} autoComplete="current-password" required />
                <button type="button" className="btn ghost icon sm" style={{ position: 'absolute', left: 4, top: 5 }} onClick={() => setShow(!show)} aria-label="إظهار كلمة المرور">{show ? <EyeOff /> : <Eye />}</button>
              </div>
            </label>
            <label className="remember">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> تذكرني على هذا الجهاز
            </label>
            {err && <div className="err" role="alert">{err}</div>}
            <button className="btn primary" style={{ height: 50, marginTop: 4 }} disabled={busy}><LogIn className={busy ? 'spin' : ''} />{busy ? 'جارٍ الدخول…' : 'دخول'}</button>
          </form>
          {firstRun && <div className="first">التشغيل الأول: اسم المستخدم <b className="en">admin</b> وكلمة المرور <b className="en">admin</b> — سيُطلب تغييرها فوراً.</div>}
        </div>
        <p className="auth-foot">{settings.hospitalAr} · {settings.clusterAr}</p>
      </section>

      <aside className="auth-visual" aria-hidden="true">
        <img src={scene} alt="" />
        <div className="auth-cap">
          <span className="en">Infection Prevention &amp; Control</span>
          <h2>الوقاية من العدوى ومكافحتها</h2>
          <p>جولات تدقيق ميدانية وفق الدليل الوطني لمدققي مكافحة العدوى — وزارة الصحة</p>
          <ul>
            <li><ShieldCheck />قوائم تدقيق معتمدة</li>
            <li><FileSpreadsheet />تقارير PDF و Excel</li>
            <li><RefreshCw />{mode === 'server' ? 'مزامنة فورية بين الأجهزة' : 'يعمل دون اتصال'}</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

export function ChangePassword({ forced }) {
  const { user, changeOwnPassword, logout } = useStore();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [cur, setCur] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (p1.length < 6) return setErr('كلمة المرور يجب ألا تقل عن 6 أحرف');
    if (p1 !== p2) return setErr('كلمتا المرور غير متطابقتين');
    try { await changeOwnPassword({ current: cur, password: p1, name: name.trim() || user.name, forced }); }
    catch (x) { return setErr(x.message); }
    toast('تم تحديث بيانات الحساب');
    if (!forced) go('/');
  };
  const body = (
    <form onSubmit={submit} style={{ display: 'grid', gap: 12, textAlign: 'start' }}>
      <label className="field"><span>الاسم الظاهر في التقارير</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></label>
      {!forced && <label className="field"><span>كلمة المرور الحالية</span><input className="input" type="password" value={cur} onChange={(e) => setCur(e.target.value)} required /></label>}
      <label className="field"><span>كلمة المرور الجديدة</span><input className="input" type="password" value={p1} onChange={(e) => { setP1(e.target.value); setErr(''); }} required autoComplete="new-password" /></label>
      <label className="field"><span>تأكيد كلمة المرور</span><input className="input" type="password" value={p2} onChange={(e) => { setP2(e.target.value); setErr(''); }} required autoComplete="new-password" /></label>
      {err && <div className="err" style={{ color: 'var(--bad)', fontWeight: 700, fontSize: 13 }}>{err}</div>}
      <div className="btn-row" style={{ justifyContent: 'space-between' }}>
        <button className="btn primary"><KeyRound />حفظ</button>
        <button type="button" className="btn ghost" onClick={logout}>تسجيل الخروج</button>
      </div>
    </form>
  );
  if (forced) return (
    <div className="login"><div className="glass strong card">
      <h1>مرحباً بك 👋</h1><p className="sub">لحماية النظام، عيّن اسمك وكلمة مرور جديدة قبل المتابعة.</p>{body}
    </div></div>
  );
  return (
    <div className="page">
      <div className="ph"><div className="t"><span className="eyebrow">الحساب</span><h1>{user.name}</h1><p>اسم المستخدم: <span className="en">{user.username}</span> · {user.role === 'admin' ? 'مدير النظام' : 'مدقق'}</p></div></div>
      <div className="glass pad" style={{ maxWidth: 520 }}>{body}</div>
    </div>
  );
}
