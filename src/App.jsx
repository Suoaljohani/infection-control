import { useEffect } from 'react';
import { House, ClipboardCheck, History as HistoryIcon, ChartColumn, Settings, LogOut, Plus, CloudOff, Library } from 'lucide-react';
import { useStore, useRoute, go } from './lib/store.jsx';
import { initials } from './lib/utils.js';
import { useToast } from './components/ui.jsx';
import mark from './assets/mark.svg';
import Login, { ChangePassword } from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import NewRound from './pages/NewRound.jsx';
import Runner from './pages/Runner.jsx';
import RoundView from './pages/RoundView.jsx';
import History from './pages/History.jsx';
import Reports from './pages/Reports.jsx';
import Admin from './pages/Admin.jsx';
import TemplateEditor from './pages/TemplateEditor.jsx';
import Policies from './pages/Policies.jsx';
import PublicPolicies from './pages/PublicPolicies.jsx';

function Aurora() { return <div className="aurora" aria-hidden="true"><i /><i /><i /><i /></div>; }

function parse(hash) {
  const [path, qs] = hash.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}

export default function App() {
  const { ready, user, isAdmin, rounds, settings, logout, bootError, online, mode } = useStore();
  const hash = useRoute();
  const toast = useToast();
  useEffect(() => {
    const on = (e) => toast(e.detail, 'bad');
    addEventListener('ipc-error', on); return () => removeEventListener('ipc-error', on);
  }, [toast]);
  // QR link: read-only policies, no account and no other page of the app
  const pub = parse(hash);
  if (pub.parts[0] === 'p' && pub.parts[1]) return <><Aurora /><PublicPolicies token={pub.parts[1]} dep={pub.q.get('d') || ''} /></>;
  if (bootError) return <><Aurora /><div className="login"><div className="glass strong card"><img src={mark} alt="" style={{ width: 64 }} /><h1>تعذر الاتصال بقاعدة البيانات</h1><p className="sub">{bootError}</p><button className="btn primary" onClick={() => location.reload()}>إعادة المحاولة</button></div></div></>;
  if (!ready) return <><Aurora /><div className="login"><img src={mark} alt="" style={{ width: 72, opacity: .8, animation: 'pageIn 1s ease infinite alternate' }} /></div></>;
  if (!user) return <><Aurora /><Login /></>;
  if (user.mustChange) return <><Aurora /><ChangePassword forced /></>;

  const { parts, q } = parse(hash);
  const top = parts[0] || '';
  let page;
  if (top === 'new') page = <NewRound preset={q.get('t')} />;
  else if (top === 'round' && parts[1]) {
    const r = rounds.find((x) => x.id === parts[1]);
    page = !r ? <NotFound /> : r.status === 'draft' && parts[2] !== 'view' ? <Runner key={r.id} round={r} /> : <RoundView key={r.id} round={r} />;
  } else if (top === 'history') page = <History />;
  else if (top === 'reports') page = <Reports />;
  else if (top === 'policies') page = <Policies />;
  else if (top === 'admin' && isAdmin) page = parts[1] === 'template' ? <TemplateEditor id={parts[2]} /> : <Admin tab={parts[1]} />;
  else if (top === 'account') page = <ChangePassword />;
  else page = <Home />;

  const nav = [
    { to: '', label: 'الرئيسية', I: House },
    { to: 'new', label: 'جولة جديدة', I: ClipboardCheck },
    { to: 'history', label: 'سجل الجولات', I: HistoryIcon },
    { to: 'reports', label: 'التقارير', I: ChartColumn },
    { to: 'policies', label: 'السياسات', I: Library },
    ...(isAdmin ? [{ to: 'admin', label: 'الإدارة', I: Settings }] : []),
  ];
  const on = (to) => (to === '' ? top === '' : top === to || (to === 'history' && top === 'round'));

  return (
    <>
      <Aurora />
      <div className="app">
        <aside className="sidebar glass strong">
          <div className="brand">
            <img src={mark} alt="" />
            <div><b>جولات مكافحة العدوى</b><small>{settings.hospitalAr}</small></div>
          </div>
          <nav className="nav">
            {nav.map(({ to, label, I }) => <a key={to} href={`#/${to}`} className={on(to) ? 'on' : ''}><I />{label}</a>)}
          </nav>
          <div className="side-foot">
            <a href="#/account" className="avatar" title="الحساب" style={{ textDecoration: 'none' }}>{initials(user.name)}</a>
            <div className="who"><b>{user.name}</b><small>{user.role === 'admin' ? 'مدير النظام' : 'مدقق مكافحة العدوى'}</small></div>
            <button className="btn ghost icon sm" onClick={logout} title="تسجيل الخروج" aria-label="تسجيل الخروج"><LogOut /></button>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <img src={mark} alt="" />
            <div><b>جولات مكافحة العدوى</b><small>{settings.hospitalAr}</small></div>
            <span className="sp" />
            {isAdmin && <a href="#/admin" className={`btn ghost icon sm ${on('admin') ? 'on' : ''}`} aria-label="الإدارة"><Settings /></a>}
            <a href="#/account" className="avatar" style={{ width: 34, height: 34, fontSize: 12, textDecoration: 'none' }}>{initials(user.name)}</a>
          </header>
          {mode === 'server' && !online && <div className="offline glass"><CloudOff size={18} /><span>لا يوجد اتصال بالخادم — تُحفظ الجولات على هذا الجهاز وتُرسل تلقائياً عند عودة الاتصال.</span></div>}
          {page}
        </main>

        <nav className="tabbar glass strong">
          <a href="#/" className={on('') ? 'on' : ''}><House />الرئيسية</a>
          <a href="#/history" className={on('history') ? 'on' : ''}><HistoryIcon />السجل</a>
          <a href="#/new" className="fab" aria-label="جولة جديدة"><Plus /></a>
          <a href="#/policies" className={on('policies') ? 'on' : ''}><Library />السياسات</a>
          <a href="#/reports" className={on('reports') ? 'on' : ''}><ChartColumn />التقارير</a>
        </nav>
      </div>
    </>
  );
}

function NotFound() {
  return <div className="page"><div className="glass empty"><b>الجولة غير موجودة</b><button className="btn" onClick={() => go('/history')}>العودة للسجل</button></div></div>;
}
