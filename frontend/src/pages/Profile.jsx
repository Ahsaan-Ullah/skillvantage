import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Building2, Check, GraduationCap, Plus, Sparkles, Target } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { CATEGORIES, LEVELS } from '../constants';
import { validateProfile, validateSkill } from '../validate';
import { useToast } from '../components/Toast';
import { AIBadge, Avatar, Empty, ErrorBox, PageHeader, SkillBadge } from '../components/ui';

function SkillEditor({ title, hint, icon: Icon, accent, skills, withLevel, onChange, saving }) {
  const blank = { name: '', category: '', level: withLevel ? 'Intermediate' : undefined };
  const [draft, setDraft] = useState(blank);
  const [error, setError] = useState(null);

  function add(e) {
    e.preventDefault();
    const err = validateSkill(draft, skills, withLevel);
    setError(err);
    if (err) return;
    const skill = withLevel
      ? { name: draft.name.trim(), category: draft.category, level: draft.level }
      : { name: draft.name.trim(), category: draft.category };
    onChange([...skills, skill]);
    setDraft(blank);
  }

  return (
    <section className="card space-y-4 p-6">
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accent}`}><Icon size={19} /></span>
        <div className="flex-1">
          <h2 className="font-heading text-base">{title} <span className="text-sm font-normal text-muted">({skills.length})</span></h2>
          <p className="text-xs text-muted">{hint}</p>
        </div>
      </div>
      <div className="flex min-h-9 flex-wrap gap-2">
        {skills.length === 0 && <span className="text-sm text-muted">Nothing here yet — add your first one below.</span>}
        {skills.map((s) => (
          <SkillBadge key={s.name} skill={s} onRemove={() => onChange(skills.filter((x) => x !== s))} />
        ))}
      </div>
      <div className="flex flex-col gap-2 rounded-xl bg-page p-3 sm:flex-row sm:flex-wrap">
        <input className="input min-w-0 sm:flex-1" placeholder="Skill name, e.g. Python Programming" value={draft.name} maxLength={50}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add(e)} aria-label={`${title}: skill name`} />
        <select className="input sm:w-40" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} aria-label="Category">
          <option value="">Category…</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        {withLevel && (
          <select className="input sm:w-36" value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value })} aria-label="Level">
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
        )}
        <button type="button" className="btn-primary btn-sm" onClick={add} disabled={saving}><Plus size={14} /> Add</button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </section>
  );
}

const has = (list, skill) => list.some((s) => s.name.toLowerCase() === skill.name.toLowerCase());

function AISkillHelper({ user, onAdd }) {
  const toast = useToast();
  const [about, setAbout] = useState(user.bio || '');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function suggest() {
    const text = about.trim();
    if (text.length < 10 || text.length > 1000) {
      setError({ message: 'Write 10-1000 characters about yourself first.' });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.aiSuggestSkills(user.id, text);
      setResult(res);
      if (res.fallback) toast.info(res.fallback);
      else toast.success(`Found ${res.offeredSkills.length + res.desiredSkills.length} skill suggestions`);
    } catch (err) {
      setError(err);
      toast.error(err);
    } finally {
      setLoading(false);
    }
  }

  const group = (title, kind, skills) => {
    const pending = skills.filter((s) => !has(user[kind], s));
    return skills.length > 0 && (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">{title}</h3>
          {pending.length > 1 && (
            <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => onAdd(kind, pending)}>Add all</button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => {
            const added = has(user[kind], s);
            return (
              <button key={s.name} type="button" disabled={added} onClick={() => onAdd(kind, [s])}
                className="rounded-full border border-dashed border-primary/40 transition hover:border-solid hover:bg-white disabled:border-solid disabled:border-emerald-300 disabled:opacity-60"
                title={added ? 'Added' : 'Click to add'}>
                <span className="flex items-center gap-1 pr-2.5"><SkillBadge skill={s} /><span className="text-primary">{added ? <Check size={13} strokeWidth={3} /> : <Plus size={13} strokeWidth={3} />}</span></span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary-soft via-white to-fuchsia-50 p-6 shadow-soft">
      <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-orchid/15 blur-2xl" />
      <div className="relative space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-primary" />
          <h2 className="font-heading text-base">Tell us about yourself</h2>
          <AIBadge />
        </div>
        <textarea rows={3} className="input resize-none" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={1000}
          placeholder="e.g. I'm a CS student, I build websites in React and love photography. I want to learn video editing… (English or Roman Urdu)" />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" onClick={suggest} disabled={loading}>
            <Sparkles size={15} className={loading ? 'animate-spin' : ''} /> {loading ? 'Thinking…' : 'Suggest skills with AI'}
          </button>
          <span className="text-xs text-muted">{about.length}/1000</span>
        </div>
        <ErrorBox error={error} />
        {result?.fallback && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{result.fallback}</p>}
        {result?.ai && !result.offeredSkills.length && !result.desiredSkills.length && (
          <p className="text-sm text-muted">No new skills found — try adding more detail.</p>
        )}
        {result && group('You could teach', 'offeredSkills', result.offeredSkills)}
        {result && group('You might want to learn', 'desiredSkills', result.desiredSkills)}
      </div>
    </section>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(() => ({
    name: user.name, email: user.email, university: user.university || '', department: user.department || '', bio: user.bio || '',
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function save(patch, successMessage = 'Profile saved') {
    setError(null);
    setSaving(true);
    try {
      const updated = await api.updateStudent(user.id, patch);
      setUser(updated);
      toast.success(successMessage);
      return true;
    } catch (err) {
      setError(err);
      toast.error(err);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function saveInfo(e) {
    e.preventDefault();
    const errs = validateProfile(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) toast.error('Please fix the highlighted fields.');
    else save(form);
  }

  const field = (k, label, props = {}) => (
    <div>
      <label className="label" htmlFor={k}>{label}</label>
      {props.textarea
        ? <textarea id={k} rows={3} className="input resize-none" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
        : <input id={k} type={props.type || 'text'} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
      {fieldErrors[k] && <p className="field-error">{fieldErrors[k]}</p>}
    </div>
  );

  return (
    <>
      <PageHeader title="My Profile" crumbs={['Profile']} subtitle="Keep your skills up to date — better profiles get better matches." />
      <div className="container-page grid gap-6 py-8 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          <section className="card overflow-hidden">
            <div className="h-24 bg-brand" />
            <div className="-mt-12 px-6 pb-6">
              <Avatar student={user} size="xl" ring className="bg-white" />
              <h2 className="mt-3 font-heading text-xl">{user.name}</h2>
              <p className="text-sm text-muted">{user.email}</p>
              <div className="mt-3 space-y-1.5 text-sm text-ink/80">
                {user.university && <div className="flex items-center gap-2"><Building2 size={15} className="text-muted" /> {user.university}</div>}
                {user.department && <div className="flex items-center gap-2"><GraduationCap size={15} className="text-muted" /> {user.department}</div>}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-emerald-50 p-3"><div className="font-display text-xl font-bold text-success">{user.offeredSkills.length}</div><div className="text-xs text-muted">Can teach</div></div>
                <div className="rounded-xl bg-primary-soft p-3"><div className="font-display text-xl font-bold text-primary">{user.desiredSkills.length}</div><div className="text-xs text-muted">Wants to learn</div></div>
              </div>
            </div>
          </section>

          <form onSubmit={saveInfo} className="card space-y-4 p-6" noValidate>
            <h2 className="font-heading text-base">Personal info</h2>
            {field('name', 'Full name')}
            {field('email', 'Email', { type: 'email' })}
            {field('university', 'University')}
            {field('department', 'Department')}
            {field('bio', `Bio (${form.bio.length}/300)`, { textarea: true })}
            <button className="btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
          </form>
        </div>

        <div className="space-y-6 lg:col-span-3">
          <ErrorBox error={error} />
          <AISkillHelper user={user} onAdd={(kind, skills) =>
            save({ [kind]: [...user[kind], ...skills.filter((s) => !has(user[kind], s))] }, `Added ${skills.length} skill${skills.length === 1 ? '' : 's'}`)} />
          <SkillEditor title="Skills I can teach" hint="These appear in the marketplace. Include your level." withLevel saving={saving}
            icon={GraduationCap} accent="bg-emerald-50 text-success"
            skills={user.offeredSkills} onChange={(offeredSkills) => save({ offeredSkills }, 'Teaching skills updated')} />
          <SkillEditor title="Skills I want to learn" hint="Used to find students who can teach you." saving={saving}
            icon={BookOpen} accent="bg-primary-soft text-primary"
            skills={user.desiredSkills} onChange={(desiredSkills) => save({ desiredSkills }, 'Learning goals updated')} />
          {user.offeredSkills.length === 0 && user.desiredSkills.length === 0 && (
            <Empty icon={Target} title="Let's get you matched" action={<Link to="/onboarding" className="btn-primary btn-sm">Use the 3-step setup</Link>}>
              Add one skill you can teach and one you want to learn. The quick setup takes under a minute.
            </Empty>
          )}
        </div>
      </div>
    </>
  );
}
