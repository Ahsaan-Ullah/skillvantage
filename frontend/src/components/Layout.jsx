import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight, ArrowRight, ChevronDown, Home, LayoutGrid, LogOut, Menu, Search, Store, User, Users, X,
} from 'lucide-react';
import { useAuth } from '../auth';
import { CATEGORIES, CATEGORY_ICONS } from '../constants';
import { Avatar } from './ui';

export function Logo({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="SkillSwap home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-[0_6px_16px_rgba(91,76,245,0.35)]">
        <ArrowLeftRight size={18} strokeWidth={2.75} />
      </span>
      <span className={`font-display text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
        Skill<span className={light ? 'text-fuchsia-300' : 'text-gradient'}>Swap</span>
      </span>
    </Link>
  );
}

export function AnnouncementBar() {
  return (
    <div className="bg-brand text-white">
      <div className="container-page flex items-center justify-center gap-2 py-2 text-center text-xs font-medium sm:text-sm">
        <span>Swap a skill this week — it&apos;s 100% free</span>
        <Link to="/marketplace" className="inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline">
          Start now <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onOutside]);
}

function ExploreMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary/15">
        <LayoutGrid size={15} /> Explore <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-12 left-0 z-50 grid w-80 animate-fade-up grid-cols-2 gap-1 rounded-2xl border border-line bg-white p-2 shadow-lift">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c];
            return (
              <Link key={c} to={`/marketplace?category=${c}`} onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-primary-soft hover:text-primary">
                <Icon size={16} className="text-primary" /> {c}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SearchBar({ className = '', onDone }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  return (
    <form role="search" className={`relative ${className}`}
      onSubmit={(e) => { e.preventDefault(); navigate(`/marketplace${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); onDone?.(); }}>
      <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to learn?" aria-label="Search skills"
        className="w-full rounded-full border border-line bg-page py-2.5 pr-4 pl-10 text-sm transition placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 focus:outline-none" />
    </form>
  );
}

const NAV_LINKS = [
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/matches', label: 'Matches' },
  { to: '/dashboard', label: 'Dashboard' },
];

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pr-3 pl-1 hover:border-primary/30" aria-expanded={open}>
        <Avatar student={user} size="sm" />
        <span className="hidden max-w-28 truncate text-sm font-semibold lg:inline">{user.name.split(' ')[0]}</span>
        <ChevronDown size={14} className="text-muted" />
      </button>
      {open && (
        <div className="absolute top-13 right-0 z-50 w-56 animate-fade-up rounded-2xl border border-line bg-white p-2 shadow-lift">
          <div className="border-b border-line px-3 pt-1 pb-2">
            <div className="truncate text-sm font-semibold">{user.name}</div>
            <div className="truncate text-xs text-muted">{user.email}</div>
          </div>
          <Link to="/profile" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-page"><User size={15} /> My profile</Link>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-page"><ArrowLeftRight size={15} /> My exchanges</Link>
          <button onClick={() => { logout(); navigate('/'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={15} /> Log out</button>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const close = () => setMobileOpen(false);

  const link = ({ isActive }) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition ${isActive ? 'bg-primary-soft text-primary' : 'text-ink/80 hover:text-primary'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-lg">
      <div className="container-page flex h-16 items-center gap-4">
        <Logo />
        <div className="hidden lg:block"><ExploreMenu /></div>
        <SearchBar className="hidden flex-1 md:block lg:max-w-sm" />
        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => <NavLink key={l.to} to={l.to} className={link}>{l.label}</NavLink>)}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          {user ? <UserMenu /> : (
            <>
              <Link to="/login" className="btn-outline btn-sm hidden sm:inline-flex">Login</Link>
              <Link to="/login?mode=signup" className="btn-primary btn-sm">Sign up</Link>
            </>
          )}
          <button className="rounded-full p-2 text-ink hover:bg-page lg:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade-up border-t border-line bg-white lg:hidden" onClick={(e) => e.target.closest('a') && close()}>
          <div className="container-page space-y-4 py-4">
            <SearchBar onDone={close} />
            <nav className="grid gap-1">
              {NAV_LINKS.map((l) => <NavLink key={l.to} to={l.to} className={link}>{l.label}</NavLink>)}
              {user && <NavLink to="/profile" className={link}>Profile</NavLink>}
              {!user && <NavLink to="/login" className={link}>Login</NavLink>}
            </nav>
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Explore categories</div>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <Link key={c} to={`/marketplace?category=${c}`} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary">{c}</Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function BottomNav() {
  const { user } = useAuth();
  const items = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/marketplace', label: 'Explore', icon: Store },
    { to: '/matches', label: 'Matches', icon: Users },
    { to: '/dashboard', label: 'Swaps', icon: ArrowLeftRight },
    { to: user ? '/profile' : '/login', label: user ? 'Profile' : 'Login', icon: User },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Bottom navigation">
      <div className="grid grid-cols-5">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={label} to={to} end={end}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Icon size={20} /> {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Footer() {
  const cols = [
    { title: 'Explore', links: [['Marketplace', '/marketplace'], ['Find matches', '/matches'], ['Exchange dashboard', '/dashboard'], ['My profile', '/profile']] },
    { title: 'Categories', links: CATEGORIES.slice(0, 5).map((c) => [c, `/marketplace?category=${c}`]) },
    { title: 'Company', links: [['About SkillSwap', '/'], ['How swapping works', '/#how-it-works'], ['Success stories', '/#stories']] },
    { title: 'Support', links: [['Get started', '/login?mode=signup'], ['Log in', '/login'], ['Ask SkillBot', '/matches']] },
  ];
  return (
    <footer className="mt-20 bg-ink text-slate-300">
      <div className="container-page grid gap-10 py-14 md:grid-cols-6">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
            A free skill exchange for university students. Teach what you know, learn what you don&apos;t — no money, just time.
          </p>
        </div>
        {cols.map((col) => (
          <div key={col.title}>
            <h4 className="mb-3 font-display text-sm font-semibold text-white">{col.title}</h4>
            <ul className="space-y-2 text-sm">
              {col.links.map(([label, to]) => (
                <li key={label}><Link to={to} className="text-slate-400 transition hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 py-5 pb-20 text-xs text-slate-500 md:pb-5">
          <span>© SkillSwap 2026. Made for students, by students.</span>
          <span>100% free · No payments, ever</span>
        </div>
      </div>
    </footer>
  );
}
