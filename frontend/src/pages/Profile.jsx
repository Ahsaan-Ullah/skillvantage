import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { CATEGORIES, LEVELS } from '../constants';
import { validateProfile, validateSkill } from '../validate';
import { Avatar, Empty, ErrorBox, SkillBadge } from '../components/ui';

function SkillEditor({ title, hint, skills, withLevel, onChange }) {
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
    <section className="card space-y-3">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-xs text-slate-500">{hint}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {skills.length === 0 && <span className="text-sm text-slate-400">None yet.</span>}
        {skills.map((s) => (
          <SkillBadge key={s.name} skill={s} onRemove={() => onChange(skills.filter((x) => x !== s))} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <input className="input flex-1 min-w-40" placeholder="Skill name, e.g. Python Programming" value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add(e)} />
        <select className="input w-auto" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
          <option value="">Category…</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        {withLevel && (
          <select className="input w-auto" value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value })}>
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
        )}
        <button type="button" className="btn-secondary" onClick={add}>Add</button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </section>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(() => ({
    name: user.name, email: user.email, university: user.university || '', department: user.department || '', bio: user.bio || '',
  }));
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');

  async function save(patch) {
    setError(null);
    setNotice('');
    try {
      const updated = await api.updateStudent(user.id, patch);
      setUser(updated);
      setNotice('Saved ✓');
      return true;
    } catch (err) {
      setError(err);
      return false;
    }
  }

  function saveInfo(e) {
    e.preventDefault();
    const errs = validateProfile(form);
    setFieldErrors(errs);
    if (!Object.keys(errs).length) save(form);
  }

  const field = (k, label, props = {}) => (
    <div>
      <label className="label" htmlFor={k}>{label}</label>
      {props.textarea
        ? <textarea id={k} rows={3} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
        : <input id={k} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
      {fieldErrors[k] && <p className="field-error">{fieldErrors[k]}</p>}
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <form onSubmit={saveInfo} className="card space-y-3 lg:col-span-2 h-fit" noValidate>
        <div className="flex items-center gap-3">
          <Avatar student={user} size="lg" />
          <div>
            <h1 className="text-xl font-bold">{user.name}</h1>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>
        {field('name', 'Full name')}
        {field('email', 'Email')}
        {field('university', 'University')}
        {field('department', 'Department')}
        {field('bio', `Bio (${form.bio.length}/300)`, { textarea: true })}
        <button className="btn-primary">Save profile</button>
      </form>

      <div className="space-y-4 lg:col-span-3">
        {(error || notice) && (error ? <ErrorBox error={error} /> : <p className="text-sm font-medium text-emerald-600">{notice}</p>)}
        <SkillEditor title="Skills I can teach" hint="These appear in the marketplace. Include your level." withLevel
          skills={user.offeredSkills} onChange={(offeredSkills) => save({ offeredSkills })} />
        <SkillEditor title="Skills I want to learn" hint="Used to find students who can teach you."
          skills={user.desiredSkills} onChange={(desiredSkills) => save({ desiredSkills })} />
        {user.offeredSkills.length === 0 && user.desiredSkills.length === 0 && (
          <Empty>Add a skill you can teach and one you want to learn to start getting matches.</Empty>
        )}
      </div>
    </div>
  );
}
