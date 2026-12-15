import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { validateExchange } from '../validate';
import { Avatar, ErrorBox } from './ui';

/** Send a swap request to `target`. Optional `initialTeach` / `initialLearn` preselect skills. */
export default function ExchangeModal({ target, initialTeach = '', initialLearn = '', onClose, onSent }) {
  const { user } = useAuth();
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
      onSent?.(ex);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <Avatar student={target} />
          <div>
            <h2 className="text-lg font-semibold">Propose a swap with {target.name}</h2>
            <p className="text-xs text-slate-500">Time for time — no money involved.</p>
          </div>
        </div>

        {user.offeredSkills.length === 0 ? (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            You need at least one offered skill to propose a swap. <Link to="/profile" className="font-semibold underline">Add one on your profile</Link>.
          </p>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="teach">I will teach</label>
              <select id="teach" className="input" value={form.offeredSkill} onChange={set('offeredSkill')}>
                <option value="">Select one of your skills…</option>
                {user.offeredSkills.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.level})</option>)}
              </select>
              {fieldErrors.offeredSkill && <p className="field-error">{fieldErrors.offeredSkill}</p>}
            </div>
            <div>
              <label className="label" htmlFor="learn">I want to learn</label>
              <select id="learn" className="input" value={form.requestedSkill} onChange={set('requestedSkill')}>
                <option value="">Select one of {target.name.split(' ')[0]}'s skills…</option>
                {target.offeredSkills.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.level})</option>)}
              </select>
              {fieldErrors.requestedSkill && <p className="field-error">{fieldErrors.requestedSkill}</p>}
            </div>
            <div>
              <label className="label" htmlFor="msg">Message <span className="font-normal text-slate-400">({form.message.length}/500)</span></label>
              <textarea id="msg" rows={3} className="input" value={form.message} onChange={set('message')} placeholder="Say hi and suggest a time…" />
              {fieldErrors.message && <p className="field-error">{fieldErrors.message}</p>}
            </div>
          </>
        )}

        <ErrorBox error={error} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving || user.offeredSkills.length === 0}>{saving ? 'Sending…' : 'Send request'}</button>
        </div>
      </form>
    </div>
  );
}
