import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, BookOpen, GraduationCap, Pencil, Sparkles, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { validateExchange } from '../validate';
import { AIBadge, Avatar, ErrorBox } from './ui';
import { useToast } from './Toast';

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Best default swap between me and target: a skill they want from me, and one I want from them. */
export function suggestSkills(me, target) {
  const teach = me.offeredSkills.find((o) => target.desiredSkills.some((d) => same(d.name, o.name))) || me.offeredSkills[0];
  const learn = target.offeredSkills.find((o) => me.desiredSkills.some((d) => same(d.name, o.name))) || target.offeredSkills[0];
  return { teach: teach?.name || '', learn: learn?.name || '' };
}

/** One-click swap confirmation. Skills are pre-filled; the message is optional. */
export default function ExchangeModal({ target, initialTeach = '', initialLearn = '', onClose, onSent }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(() => {
    const d = suggestSkills(user, target);
    return { offeredSkill: initialTeach || d.teach, requestedSkill: initialLearn || d.learn, message: '' };
  });
  const [editing, setEditing] = useState(false);
  const [aiDrafted, setAiDrafted] = useState(null); // null | true (AI) | false (template fallback)
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [writing, setWriting] = useState(false);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (k === 'message') setAiDrafted(null);
  };
  const noSkills = user.offeredSkills.length === 0;
  const targetFirst = target.name.split(' ')[0];

  async function aiWrite() {
    if (!form.offeredSkill || !form.requestedSkill) {
      setEditing(true);
      toast.info('Pick both skills first, then let AI write the message.');
      return;
    }
    setWriting(true);
    try {
      const res = await api.aiMessage({ fromId: user.id, toId: target.id, offeredSkill: form.offeredSkill, requestedSkill: form.requestedSkill });
      setForm((f) => ({ ...f, message: res.message }));
      setAiDrafted(res.ai);
      if (!res.ai) toast.info('AI is busy right now, so we drafted a message for you instead.');
    } catch (err) {
      toast.error(err);
    } finally {
      setWriting(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    const errs = validateExchange(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) { setEditing(true); return; }
    setSaving(true);
    setError(null);
    try {
      const ex = await api.createExchange({ fromId: user.id, toId: target.id, ...form });
      toast.success(`Request sent to ${ex.to.name}. You'll teach ${ex.offeredSkill} and learn ${ex.requestedSkill}.`);
      onSent?.(ex);
      onClose();
    } catch (err) {
      setError(err);
      toast.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate
        className="max-h-[92vh] w-full max-w-md animate-fade-up space-y-4 overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl"
        role="dialog" aria-modal="true" aria-labelledby="swap-title">
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 items-center">
            <Avatar student={user} size="sm" ring />
            <span className="z-10 -mx-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white"><ArrowLeftRight size={12} /></span>
            <Avatar student={target} size="sm" ring />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="swap-title" className="truncate font-heading text-base">Swap with {target.name}</h2>
            <p className="text-xs text-muted">Free, time-for-time exchange</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-muted hover:bg-page hover:text-ink" aria-label="Close"><X size={18} /></button>
        </div>

        {noSkills ? (
          <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
            Add at least one skill you can teach before proposing a swap.
            <Link to="/onboarding" onClick={onClose} className="btn-primary btn-sm mt-3 w-full"><GraduationCap size={14} /> Add my skills <ArrowRight size={14} /></Link>
          </div>
        ) : (
          <>
            {!editing ? (
              <div className="rounded-2xl border border-line bg-page p-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-white p-3">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-success"><GraduationCap size={13} /> You teach</div>
                    <div className="mt-1 font-semibold text-ink">{form.offeredSkill || '—'}</div>
                  </div>
                  <div className="rounded-xl bg-white p-3">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-primary"><BookOpen size={13} /> You learn</div>
                    <div className="mt-1 font-semibold text-ink">{form.requestedSkill || '—'}</div>
                  </div>
                </div>
                <button type="button" onClick={() => setEditing(true)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-primary">
                  <Pencil size={12} /> Change skills
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="label flex items-center gap-1.5" htmlFor="teach"><GraduationCap size={15} className="text-success" /> I will teach</label>
                  <select id="teach" className="input" value={form.offeredSkill} onChange={set('offeredSkill')}>
                    <option value="">Select one of your skills…</option>
                    {user.offeredSkills.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.level})</option>)}
                  </select>
                  {fieldErrors.offeredSkill && <p className="field-error">{fieldErrors.offeredSkill}</p>}
                </div>
                <div>
                  <label className="label flex items-center gap-1.5" htmlFor="learn"><BookOpen size={15} className="text-primary" /> I want to learn</label>
                  <select id="learn" className="input" value={form.requestedSkill} onChange={set('requestedSkill')}>
                    <option value="">Select one of {targetFirst}&apos;s skills…</option>
                    {target.offeredSkills.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.level})</option>)}
                  </select>
                  {fieldErrors.requestedSkill && <p className="field-error">{fieldErrors.requestedSkill}</p>}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-ink" htmlFor="msg">Message <span className="font-normal text-muted">(optional)</span></label>
                <button type="button" onClick={aiWrite} disabled={writing}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary transition hover:bg-primary/15 disabled:opacity-60">
                  <Sparkles size={12} className={writing ? 'animate-spin' : ''} /> {writing ? 'Writing…' : 'AI write message'}
                </button>
              </div>
              <textarea id="msg" rows={4} className="input resize-none" value={form.message} onChange={set('message')} maxLength={500}
                placeholder={`Say salam to ${targetFirst} and suggest a time, or let AI write it.`} />
              <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
                <span>{aiDrafted !== null && <AIBadge off={!aiDrafted} />}</span>
                <span>{form.message.length}/500</span>
              </div>
              {fieldErrors.message && <p className="field-error">{fieldErrors.message}</p>}
            </div>
          </>
        )}

        <ErrorBox error={error} />
        <div className="flex gap-2">
          <button type="button" className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          <button className="btn-primary flex-[2]" disabled={saving || noSkills}>{saving ? 'Sending…' : 'Confirm request'}</button>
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
      toast.info('Log in or sign up to request a swap. It only takes a few seconds.');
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
