import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import { Avatar } from './components/ui';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Marketplace from './pages/Marketplace';
import Matches from './pages/Matches';
import Dashboard from './pages/Dashboard';
import SkillBot from './components/SkillBot';

function Nav() {
  const { user, logout } = useAuth();
  const link = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`;
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <NavLink to="/" className="mr-4 text-xl font-bold text-indigo-600">Skill<span className="text-slate-900">Swap</span></NavLink>
        <nav className="flex flex-1 flex-wrap gap-1">
          <NavLink to="/" end className={link}>Marketplace</NavLink>
          <NavLink to="/matches" className={link}>Matches</NavLink>
          <NavLink to="/dashboard" className={link}>Exchanges</NavLink>
          <NavLink to="/profile" className={link}>Profile</NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <Avatar student={user} size="sm" />
          <span className="hidden text-sm font-medium sm:inline">{user.name}</span>
          <button className="btn-secondary" onClick={logout}>Log out</button>
        </div>
      </div>
    </header>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-center text-slate-500">Loading…</p>;
  if (!user) return <Login />;
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Marketplace />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <SkillBot key={user.id} />
    </>
  );
}
