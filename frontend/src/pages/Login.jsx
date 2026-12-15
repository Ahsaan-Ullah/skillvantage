import { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, CheckCircle2, Search, UserX } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { validateSignup } from '../validate';
import { useToast } from '../components/Toast';
import { Avatar, Empty, ErrorBox, Skeleton } from '../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'signup' ? 'signup' : 'login';
  const from = location.state?.from || '/';

  const [students, setStudents] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState({ name: '', email: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.students().then(setStudents).catch((err) => { setLoadError(err); toast.error(err); });
  }, [toast]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return (students || []).filter((s) => !f || s.name.toLowerCase().includes(f) || (s.university || '').toLowerCase().includes(f));
  }, [students, filter]);

  if (user) return <Navigate to={from} replace />;

  function pick(s) {
    login(s);
    toast.success(`Welcome back, ${s.name.split(' ')[0]}! 👋`);
    navigate(from, { replace: true });
  }

  async function signup(e) {
    e.preventDefault();
    const errs = validateSignup(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setError(null);
    try {
      const student = await api.createStudent(form);
      login(student);
      toast.success('Account created! Add your skills to get matched.');
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(err);
      toast.error(err);
    } finally {
      setSaving(false);
    }
  }

  const setMode = (m) => setParams(m === 'signup' ? { mode: 'signup' } : {}, { replace: true });

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="card grid overflow-hidden lg:grid-cols-5">
        <aside className="relative hidden overflow-hidden bg-brand p-10 text-white lg:col-span-2 lg:block">
          <div className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15"><ArrowLeftRight size={24} /></span>
          <h1 className="mt-6 font-display text-3xl leading-tight font-bold">Swap skills,<br />not money.</h1>
          <p className="mt-3 text-white/80">Join students teaching each other — from Python to poster design.</p>
          <ul className="mt-8 space-y-3 text-sm">
            {['Free forever — no payments, ever', 'Smart mutual matching', 'AI swap plans & SkillBot'].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 size={17} /> {t}</li>
            ))}
          </ul>
        </aside>

        <div className="p-6 sm:p-10 lg:col-span-3">
          <div className="mb-6 inline-flex rounded-full bg-page p-1 ring-1 ring-line" role="tablist">
            {[['login', 'Log in'], ['signup', 'Sign up']].map(([m, label]) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition ${mode === m ? 'bg-white text-primary shadow-soft' : 'text-muted hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>

          {mode === 'login' ? (
            <>
              <h2 className="font-heading text-2xl">Welcome back</h2>
              <p className="mt-1 text-sm text-muted">Pick your student profile to continue.</p>
              <div className="relative mt-5">
                <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
                <input className="input pl-10" placeholder="Search by name or university…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter students" />
              </div>
              <ErrorBox error={loadError} />
              <ul className="mt-4 grid max-h-[26rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {!students && !loadError && Array.from({ length: 6 }, (_, i) => <li key={i}><Skeleton className="h-16 rounded-xl!" /></li>)}
                {shown.map((s) => (
                  <li key={s.id}>
                    <button onClick={() => pick(s)}
                      className="flex w-full items-center gap-3 rounded-xl border border-line bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft">
                      <Avatar student={s} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{s.name}</div>
                        <div className="truncate text-xs text-muted">{s.university || s.email}</div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              {students && shown.length === 0 && (
                <Empty icon={UserX} title="No student found" action={<button className="btn-primary btn-sm" onClick={() => setMode('signup')}>Create an account</button>}>
                  Nobody matches “{filter}”. New here? Sign up in seconds.
                </Empty>
              )}
            </>
          ) : (
            <form onSubmit={signup} className="max-w-md space-y-4" noValidate>
              <div>
                <h2 className="font-heading text-2xl">Create your account</h2>
                <p className="mt-1 text-sm text-muted">It&apos;s free — you&apos;ll add your skills next.</p>
              </div>
              <div>
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ayesha Khan" />
                {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
              </div>
              <div>
                <label className="label" htmlFor="email">University email</label>
                <input id="email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@university.edu.pk" />
                {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
              </div>
              <ErrorBox error={error} />
              <button className="btn-primary w-full py-3" disabled={saving}>{saving ? 'Creating…' : 'Create free account'}</button>
              <p className="text-center text-sm text-muted">
                Already have a profile? <button type="button" className="font-semibold text-primary hover:underline" onClick={() => setMode('login')}>Log in</button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
