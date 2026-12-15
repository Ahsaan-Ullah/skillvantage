import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { validateSignup } from '../validate';
import { Avatar, ErrorBox } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [form, setForm] = useState({ name: '', email: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.students().then(setStudents).catch(setLoadError); }, []);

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
      navigate('/profile');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-indigo-600">Skill<span className="text-slate-900">Swap</span></h1>
        <p className="mt-2 text-slate-600">Teach what you know, learn what you don't. Student skill exchange — no money, just time.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <section className="card md:col-span-2">
          <h2 className="mb-3 font-semibold">Continue as a student</h2>
          <ErrorBox error={loadError} />
          <ul className="grid gap-2 sm:grid-cols-2">
            {students.map((s) => (
              <li key={s.id}>
                <button onClick={() => login(s)} className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-3 text-left hover:border-indigo-400 hover:bg-indigo-50">
                  <Avatar student={s} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{s.name}</div>
                    <div className="truncate text-xs text-slate-500">{s.university || s.email}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <form onSubmit={signup} className="card h-fit space-y-3" noValidate>
          <h2 className="font-semibold">New here? Sign up</h2>
          <div>
            <label className="label" htmlFor="name">Full name</label>
            <input id="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>
          <div>
            <label className="label" htmlFor="email">University email</label>
            <input id="email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>
          <ErrorBox error={error} />
          <button className="btn-primary w-full" disabled={saving}>{saving ? 'Creating…' : 'Create account'}</button>
        </form>
      </div>
    </div>
  );
}
