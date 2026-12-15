import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { AIBadge, Avatar, Empty, ErrorBox, StatusBadge } from '../components/ui';

const SECTIONS = [
  { key: 'incoming', title: 'Incoming requests', hint: 'Waiting for your answer' },
  { key: 'outgoing', title: 'Sent requests', hint: 'Waiting for the other student' },
  { key: 'accepted', title: 'Active exchanges', hint: 'In progress — mark completed when done' },
  { key: 'completed', title: 'Completed', hint: 'Skills successfully swapped' },
  { key: 'rejected', title: 'Declined', hint: '' },
];

function SwapPlan({ plan, me, onRegenerate, generating }) {
  const isAI = plan.source === 'ai';
  return (
    <details className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-2 text-sm" open>
      <summary className="flex cursor-pointer items-center gap-2 font-medium text-indigo-700">
        4-week swap plan <AIBadge off={!isAI} />
      </summary>
      <ol className="mt-2 space-y-2">
        {plan.weeks.map((w) => (
          <li key={w.week}>
            <div className="text-xs font-semibold text-slate-700">Week {w.week}{w.goal && ` — ${w.goal}`}</div>
            <ul className="mt-1 space-y-0.5">
              {w.sessions.map((s, i) => (
                <li key={i} className="text-xs text-slate-600">
                  <span className={`font-medium ${s.teacher === me.name ? 'text-emerald-700' : 'text-sky-700'}`}>
                    {s.teacher === me.name ? 'You teach' : `${s.teacher.split(' ')[0]} teaches`}
                  </span>{' '}
                  ({s.minutes} min): {s.topic}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {plan.tips?.length > 0 && <p className="mt-2 text-xs text-slate-500">💡 {plan.tips.join(' · ')}</p>}
      <button className="btn-secondary mt-2 px-2 py-1 text-xs" disabled={generating} onClick={onRegenerate}>
        {generating ? 'Generating…' : '↻ Regenerate'} <AIBadge />
      </button>
    </details>
  );
}

function ExchangeCard({ ex, me, onAction, onPlan, busy, generating }) {
  const iAmSender = ex.fromId === me.id;
  const other = iAmSender ? ex.to : ex.from;
  const iTeach = iAmSender ? ex.offeredSkill : ex.requestedSkill;
  const iLearn = iAmSender ? ex.requestedSkill : ex.offeredSkill;
  return (
    <article className="card space-y-2">
      <div className="flex items-center gap-2">
        {other && <Avatar student={other} size="sm" />}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{other?.name ?? 'Unknown student'}</div>
          <div className="text-xs text-slate-500">{new Date(ex.updatedAt).toLocaleDateString()}</div>
        </div>
        <StatusBadge status={ex.status} />
      </div>
      <p className="text-sm">
        You teach <b>{iTeach}</b> <span className="text-slate-400">⇄</span> you learn <b>{iLearn}</b>
      </p>
      {ex.message && <p className="rounded-lg bg-slate-50 p-2 text-sm italic text-slate-600">“{ex.message}”</p>}
      {ex.aiPlan?.weeks ? (
        <SwapPlan plan={ex.aiPlan} me={me} generating={generating} onRegenerate={() => onPlan(ex)} />
      ) : ['accepted', 'completed'].includes(ex.status) && (
        <button className="btn-secondary px-2 py-1 text-xs" disabled={generating} onClick={() => onPlan(ex)}>
          {generating ? 'Generating swap plan…' : 'Generate 4-week swap plan'} <AIBadge />
        </button>
      )}
      <div className="flex gap-2">
        {ex.status === 'pending' && !iAmSender && (
          <>
            <button className="btn-success px-2 py-1 text-xs" disabled={busy} onClick={() => onAction(ex, 'accepted')}>Accept</button>
            <button className="btn-danger px-2 py-1 text-xs" disabled={busy} onClick={() => onAction(ex, 'rejected')}>Reject</button>
          </>
        )}
        {ex.status === 'accepted' && (
          <button className="btn-primary px-2 py-1 text-xs" disabled={busy} onClick={() => onAction(ex, 'completed')}>Mark completed</button>
        )}
      </div>
    </article>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [planningId, setPlanningId] = useState(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(() => api.dashboard(user.id).then(setData).catch(setError), [user.id]);
  useEffect(() => { load(); }, [load]);

  async function onPlan(ex) {
    setPlanningId(ex.id);
    setError(null);
    try {
      const res = await api.aiPlan(ex.id, user.id);
      setNotice(res.fallback || '');
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setPlanningId(null);
    }
  }

  async function onAction(ex, status) {
    setBusyId(ex.id);
    setError(null);
    setNotice('');
    try {
      await api.setExchangeStatus(ex.id, status, user.id);
      await load();
    } catch (err) {
      setError(err);
      return;
    } finally {
      setBusyId(null);
    }
    // Accepting kicks off the AI swap plan.
    if (status === 'accepted') onPlan(ex);
  }

  if (!data) return error ? <ErrorBox error={error} /> : <p className="text-slate-500">Loading exchanges…</p>;

  const stats = [
    { label: 'Pending (incoming)', value: data.counts.incoming, color: 'text-amber-600' },
    { label: 'Pending (sent)', value: data.counts.outgoing, color: 'text-amber-500' },
    { label: 'Accepted', value: data.counts.accepted, color: 'text-sky-600' },
    { label: 'Completed', value: data.counts.completed, color: 'text-emerald-600' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Exchange Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card">
            <div className={`text-3xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-sm text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>
      <ErrorBox error={error} />
      {notice && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{notice}</p>}
      {SECTIONS.filter((s) => s.key !== 'rejected' || data.rejected.length).map((section) => (
        <section key={section.key} className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">{section.title} <span className="text-slate-400">({data[section.key].length})</span></h2>
            {section.hint && <p className="text-xs text-slate-500">{section.hint}</p>}
          </div>
          {data[section.key].length === 0 ? <Empty>Nothing here yet.</Empty> : (
            <div className="grid gap-3 md:grid-cols-2">
              {data[section.key].map((ex) => (
                <ExchangeCard key={ex.id} ex={ex} me={user} onAction={onAction} onPlan={onPlan}
                  busy={busyId === ex.id} generating={planningId === ex.id} />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
