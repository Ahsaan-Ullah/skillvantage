import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, GraduationCap, Plus, Search, Sparkles, UserRound, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { CATEGORIES, CATEGORY_ICONS, CATEGORY_STYLES, LEVELS } from '../constants';
import { norm } from '../lib/skills';
import { useStudents } from '../lib/useStudents';
import { useToast } from '../components/Toast';
import { Avatar, ErrorBox, Skeleton } from '../components/ui';

const STEPS = [
  { title: 'About you', icon: UserRound },
  { title: 'I can teach', icon: GraduationCap },
  { title: 'I want to learn', icon: BookOpen },
];

/** Every skill name on the platform with its category and popularity. */
function useVocabulary(students) {
  return useMemo(() => {
    const map = new Map();
    (students || []).forEach((s) => [...s.offeredSkills, ...s.desiredSkills].forEach((k) => {
      const key = norm(k.name);
      if (!map.has(key)) map.set(key, { name: k.name, category: k.category, count: 0 });
      map.get(key).count++;
    }));
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [students]);
}

/** Chip picker with autocomplete; new skills ask for a category. */
function SkillPicker({ vocabulary, selected, onChange, withLevel, exclude = [], loading }) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const has = (name) => selected.some((s) => norm(s.name) === norm(name));
  const blocked = (name) => exclude.some((s) => norm(s.name) === norm(name));

  const text = norm(q);
  const known = vocabulary.find((v) => norm(v.name) === text);
  const suggestions = text ? vocabulary.filter((v) => norm(v.name).includes(text) && !has(v.name)).slice(0, 6) : [];
  const popular = vocabulary.filter((v) => !blocked(v.name)).slice(0, 16);

  function toggle(skill) {
    if (has(skill.name)) return onChange(selected.filter((s) => norm(s.name) !== norm(skill.name)));
    if (blocked(skill.name)) return setError(`You already teach ${skill.name}.`);
    if (selected.length >= 20) return setError('Maximum 20 skills.');
    setError('');
    onChange([...selected, withLevel ? { name: skill.name, category: skill.category, level: 'Intermediate' } : { name: skill.name, category: skill.category }]);
  }

  function addTyped(e) {
    e?.preventDefault();
    const name = q.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 50) return setError('Skill names are 2-50 characters.');
    if (has(name)) return setError('Already added.');
    const cat = known?.category || category;
    if (!cat) return setError('Pick a category for this new skill.');
    toggle({ name: known?.name || name, category: cat });
    setQ('');
    setCategory('');
  }

  return (
    <div className="space-y-5">
      <form onSubmit={addTyped} className="relative">
        <Search size={16} className="pointer-events-none absolute top-3.5 left-4 text-muted" />
        <input className="input rounded-full! pl-10" value={q} onChange={(e) => { setQ(e.target.value); setError(''); }} maxLength={50}
          placeholder="Type a skill, e.g. Python, Video Editing…" aria-label="Type a skill" autoComplete="off" />
        {text && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {suggestions.map((s) => (
              <button type="button" key={s.name} onClick={() => { toggle(s); setQ(''); }}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-white px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary-soft">
                <Plus size={12} /> {s.name}
              </button>
            ))}
            {!known && (
              <span className="inline-flex flex-wrap items-center gap-2">
                <select className="input w-auto! py-1.5! text-xs!" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category for new skill">
                  <option value="">Category…</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <button type="submit" className="btn-primary btn-sm"><Plus size={13} /> Add “{q.trim()}”</button>
              </span>
            )}
          </div>
        )}
        {error && <p className="field-error">{error}</p>}
      </form>

      <div>
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Popular on SkillSwap — tap to add</div>
        <div className="flex flex-wrap gap-2">
          {loading ? Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-8 w-28 rounded-full!" />)
            : popular.map((v) => {
              const on = has(v.name);
              const Icon = CATEGORY_ICONS[v.category];
              return (
                <button type="button" key={v.name} onClick={() => toggle(v)} aria-pressed={on}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${on
                    ? 'border-transparent bg-brand text-white shadow-[0_4px_12px_rgba(91,76,245,0.3)]'
                    : 'border-line bg-white text-ink hover:border-primary/40 hover:text-primary'}`}>
                  {on ? <Check size={14} strokeWidth={3} /> : Icon && <Icon size={14} />} {v.name}
                </button>
              );
            })}
        </div>
      </div>

      {selected.length > 0 && (
        <div className="rounded-2xl bg-page p-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Your selection ({selected.length})</div>
          <ul className="space-y-2">
            {selected.map((s) => (
              <li key={s.name} className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-2 pl-3 shadow-soft">
                <span className={`pill ${CATEGORY_STYLES[s.category]}`}>{s.category}</span>
                <span className="flex-1 text-sm font-semibold">{s.name}</span>
                {withLevel && (
                  <select className="input w-auto! py-1.5! text-xs!" value={s.level} aria-label={`${s.name} level`}
                    onChange={(e) => onChange(selected.map((x) => (x === s ? { ...x, level: e.target.value } : x)))}>
                    {LEVELS.map((l) => <option key={l}>{l}</option>)}
                  </select>
                )}
                <button type="button" onClick={() => toggle(s)} className="rounded-full p-1.5 text-muted hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${s.name}`}>
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Onboarding() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { students } = useStudents();
  const vocabulary = useVocabulary(students);
  const [step, setStep] = useState(0);
  const [info, setInfo] = useState({ name: user.name, department: user.department || '', university: user.university || '' });
  const [teach, setTeach] = useState(user.offeredSkills);
  const [learn, setLearn] = useState(user.desiredSkills);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  function validate(i) {
    const e = {};
    if (i === 0) {
      if (info.name.trim().length < 2 || info.name.trim().length > 60) e.name = 'Name must be 2-60 characters';
      if (info.department.trim().length < 2 || info.department.trim().length > 80) e.department = 'Tell us your department (2-80 characters)';
      if (info.university.length > 80) e.university = 'Max 80 characters';
    }
    if (i === 1 && teach.length === 0) e.skills = 'Pick at least one skill you can teach.';
    if (i === 2 && learn.length === 0) e.skills = 'Pick at least one skill you want to learn.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function next() {
    if (!validate(step)) return;
    if (step < 2) { setStep(step + 1); window.scrollTo(0, 0); return; }
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await api.updateStudent(user.id, {
        name: info.name.trim(), department: info.department.trim(), university: info.university.trim(),
        offeredSkills: teach, desiredSkills: learn,
      });
      setUser(updated);
      toast.success(`You're all set, ${updated.name.split(' ')[0]}! Here are your best matches.`);
      navigate('/matches', { replace: true });
    } catch (err) {
      setSaveError(err);
      toast.error(err);
    } finally {
      setSaving(false);
    }
  }

  const pct = ((step + 1) / STEPS.length) * 100;
  const StepIcon = STEPS[step].icon;

  return (
    <div className="container-page max-w-3xl! py-8 sm:py-12">
      {/* Progress */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted">
          <span>Step {step + 1} of {STEPS.length}</span>
          <span>{Math.round(pct)}% complete</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={3}>
          <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <ol className="mt-3 grid grid-cols-3 gap-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className={`flex items-center gap-1.5 text-xs font-semibold ${i <= step ? 'text-primary' : 'text-muted'}`}>
              <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${i < step ? 'bg-success text-white' : i === step ? 'bg-brand text-white' : 'bg-slate-100'}`}>
                {i < step ? <Check size={11} strokeWidth={3} /> : i + 1}
              </span>
              <span className="truncate">{s.title}</span>
            </li>
          ))}
        </ol>
      </div>

      <section key={step} className="card animate-fade-up p-6 sm:p-8">
        <div className="mb-6 flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><StepIcon size={22} /></span>
          <div>
            <h1 className="font-heading text-xl sm:text-2xl">
              {step === 0 && 'Welcome! Let’s set up your profile'}
              {step === 1 && 'What can you teach?'}
              {step === 2 && 'What do you want to learn?'}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {step === 0 && 'Just the basics. You can change everything later.'}
              {step === 1 && 'Tap the skills you know or type your own. Set your level so learners know what to expect.'}
              {step === 2 && 'Pick what you’d like to learn. We match you with students who teach it and want your skills.'}
            </p>
          </div>
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-page p-3">
              <Avatar student={{ ...user, name: info.name || user.name }} size="md" />
              <div className="text-sm"><div className="font-semibold">{info.name || 'Your name'}</div><div className="text-xs text-muted">{user.email}</div></div>
            </div>
            <div>
              <label className="label" htmlFor="ob-name">Full name</label>
              <input id="ob-name" className="input" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} maxLength={60} />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>
            <div>
              <label className="label" htmlFor="ob-dept">Department</label>
              <input id="ob-dept" className="input" value={info.department} onChange={(e) => setInfo({ ...info, department: e.target.value })}
                placeholder="e.g. Computer Science" maxLength={80} />
              {errors.department && <p className="field-error">{errors.department}</p>}
            </div>
            <div>
              <label className="label" htmlFor="ob-uni">University <span className="font-normal text-muted">(optional)</span></label>
              <input id="ob-uni" className="input" value={info.university} onChange={(e) => setInfo({ ...info, university: e.target.value })}
                placeholder="e.g. NUST" maxLength={80} />
              {errors.university && <p className="field-error">{errors.university}</p>}
            </div>
          </div>
        )}
        {step === 1 && <SkillPicker vocabulary={vocabulary} selected={teach} onChange={setTeach} withLevel loading={!students} />}
        {step === 2 && <SkillPicker vocabulary={vocabulary} selected={learn} onChange={setLearn} exclude={teach} loading={!students} />}

        {errors.skills && <p className="field-error mt-4">{errors.skills}</p>}
        <div className="mt-4"><ErrorBox error={saveError} /></div>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
          {step > 0
            ? <button type="button" className="btn-ghost" onClick={() => { setErrors({}); setStep(step - 1); }}><ArrowLeft size={16} /> Back</button>
            : <span />}
          <button type="button" className="btn-primary px-6" onClick={next} disabled={saving}>
            {step < 2 ? <>Continue <ArrowRight size={16} /></> : saving ? 'Finding matches…' : <><Sparkles size={16} /> Show my matches</>}
          </button>
        </div>
      </section>
    </div>
  );
}
