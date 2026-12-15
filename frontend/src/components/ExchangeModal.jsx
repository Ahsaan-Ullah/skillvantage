import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, BookOpen, GraduationCap, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { validateExchange } from '../validate';
import { Avatar, ErrorBox } from './ui';
import { useToast } from './Toast';

/** Send a swap request to `target`. Optional `initialTeach` / `initialLearn` preselect skills. */
export default function ExchangeModal({ target, initialTeach = '', initialLearn = '', onClose, onSent }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ offeredSkill: initialTeach, requestedSkill: initialLearn, message: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const errs = validateExchange(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setError(null);
    try {
      const ex = await api.createExchange({ fromId: user.id, toId: target.id, ...form });
      toast.success(`Swap request sent to ${ex.to.name}: you teach ${ex.offeredSkill}, you learn ${ex.requestedSkill}.`);
      onSent?.(ex);
      onClose();
    } catch (err) {
      setError(err);
      toast.error(err);
    } finally {
      setSaving(false);
    }
  }

  const noSkills = user.offeredSkills.length === 0;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate
        className="max-h-[92vh] w-full max-w-lg animate-fade-up space-y-5 overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl sm:p-7"
        role="dialog" aria-modal="true" aria-labelledby="swap-title">
        <div className="flex items-start gap-3">
          <div className="flex items-center">
            <Avatar student={user} size="md" ring />
            <span className="z-10 -mx-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white"><ArrowLeftRight size={14} /></span>
            <Avatar student={target} size="md" ring />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="swap-title" className="font-heading text-lg">Swap with {target.name}</h2>
            <p className="text-xs text-muted">Time for time — always free.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-muted hover:bg-page hover:text-ink" aria-label="Close"><X size={18} /></button>
        </div>

        {noSkills ? (
          <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
            You need at least one skill to teach before proposing a swap.{' '}
            <Link to="/profile" onClick={onClose} className="inline-flex items-center gap-1 font-semibold underline">Add one on your profile <ArrowRight size={14} /></Link>
          </div>
        ) : (
          <>
            <div>
              <label className="label flex items-center gap-1.5" htmlFor="teach"><GraduationCap size={15} className="text-primary" /> I will teach</label>
              <select id="teach" className="input" value={form.offeredSkill} onChange={set('offeredSkill')}>
                <option value="">Select one of your skills…</option>
                {user.offeredSkills.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.level})</option>)}
              </select>
              {fieldErrors.offeredSkill && <p className="field-error">{fieldErrors.offeredSkill}</p>}
            </div>
            <div>
              <label className="label flex items-center gap-1.5" htmlFor="learn"><BookOpen size={15} className="text-orchid" /> I want to learn</label>
              <select id="learn" className="input" value={form.requestedSkill} onChange={set('requestedSkill')}>
                <option value="">Select one of {target.name.split(' ')[0]}&apos;s skills…</option>
                {target.offeredSkills.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.level})</option>)}
              </select>
              {fieldErrors.requestedSkill && <p className="field-error">{fieldErrors.requestedSkill}</p>}
            </div>
            <div>
              <label className="label" htmlFor="msg">Message <span className="font-normal text-muted">({form.message.length}/500)</span></label>
              <textarea id="msg" rows={3} className="input resize-none" value={form.message} onChange={set('message')} placeholder="Say salam and suggest a time that works for you…" />
              {fieldErrors.message && <p className="field-error">{fieldErrors.message}</p>}
            </div>
          </>
        )}

        <ErrorBox error={error} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving || noSkills}>{saving ? 'Sending…' : 'Send request'}</button>
        </div>
      </form>
    </div>
  );
}

/** Opens the swap modal, or sends logged-out visitors to log in first. */
export function useSwapRequest({ onSent } = {}) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState(null);

  function request(target, { teach = '', learn = '' } = {}) {
    if (!user) {
      toast.info('Log in or sign up to request a swap — it only takes a few seconds.');
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    setState({ target, teach, learn });
  }

  const modal = state && (
    <ExchangeModal target={state.target} initialTeach={state.teach} initialLearn={state.learn}
      onClose={() => setState(null)} onSent={onSent} />
  );
  return [request, modal];
}
