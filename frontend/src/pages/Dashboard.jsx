import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Clock, Handshake, Inbox, Lightbulb, RefreshCw, Send, Trophy, Wand2, XCircle } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../components/Toast';
import { AIBadge, Avatar, Empty, ErrorBox, PageHeader, Skeleton, SkeletonCard, StatusBadge } from '../components/ui';

function SwapPlan({ plan, me, onRegenerate, generating }) {
  const isAI = plan.source === 'ai';
  return (
    <details className="group rounded-xl border border-primary/15 bg-primary-soft/40 p-3 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-primary">
        <Wand2 size={15} /> 4-week swap plan <AIBadge off={!isAI} />
        <ChevronDown size={15} className="ml-auto transition group-open:rotate-180" />
      </summary>
      <ol className="mt-3 space-y-3 border-l-2 border-primary/20 pl-3">
        {plan.weeks.map((w) => (
          <li key={w.week}>
            <div className="text-xs font-bold text-ink">Week {w.week}{w.goal && <span className="font-medium text-muted"> — {w.goal}</span>}</div>
            <ul className="mt-1 space-y-1">
              {w.sessions.map((s, i) => (
                <li key={i} className="text-xs leading-relaxed text-ink/80">
                  <span className={`font-semibold ${s.teacher === me.name ? 'text-success' : 'text-primary'}`}>
                    {s.teacher === me.name ? 'You teach' : `${s.teacher.split(' ')[0]} teaches`}
                  </span>{' '}
                  <span className="text-muted">({s.minutes} min)</span> {s.topic}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {plan.tips?.length > 0 && <p className="mt-3 flex gap-1.5 rounded-lg bg-white p-2 text-xs text-muted"><Lightbulb size={14} className="mt-px shrink-0 text-warning" /> {plan.tips.join(' · ')}</p>}
      <button className="btn-secondary btn-sm mt-3" disabled={generating} onClick={onRegenerate}>
        <RefreshCw size={13} className={generating ? 'animate-spin' : ''} /> {generating ? 'Generating…' : 'Regenerate'} <AIBadge />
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
    <article className="card lift space-y-3 p-4">
      <div className="flex items-center gap-2.5">
        {other && <Avatar student={other} size="sm" />}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{other?.name ?? 'Unknown student'}</div>
          <div className="text-[11px] text-muted">
            {ex.status === 'pending' ? (iAmSender ? 'You sent · ' : 'Sent to you · ') : ''}
            {new Date(ex.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </div>
        </div>
        <StatusBadge status={ex.status} />
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-emerald-50 p-2"><div className="font-semibold text-emerald-700">You teach</div><div className="mt-0.5 font-medium text-ink">{iTeach}</div></div>
        <div className="rounded-lg bg-primary-soft p-2"><div className="font-semibold text-primary">You learn</div><div className="mt-0.5 font-medium text-ink">{iLearn}</div></div>
      </div>
      {ex.message && <p className="rounded-lg bg-page p-2.5 text-xs italic text-muted">“{ex.message}”</p>}
      {ex.aiPlan?.weeks ? (
        <SwapPlan plan={ex.aiPlan} me={me} generating={generating} onRegenerate={() => onPlan(ex)} />
      ) : ['accepted', 'completed'].includes(ex.status) && (
        generating ? (
          <div className="space-y-2 rounded-xl border border-primary/15 bg-primary-soft/40 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary"><Wand2 size={14} className="animate-pulse" /> Drafting your swap plan… <AIBadge /></div>
            <Skeleton className="h-2.5 w-full" /><Skeleton className="h-2.5 w-4/5" /><Skeleton className="h-2.5 w-3/5" />
          </div>
        ) : (
          <button className="btn-outline btn-sm w-full" onClick={() => onPlan(ex)}>
            <Wand2 size={14} /> Generate 4-week swap plan <AIBadge />
          </button>
        )
      )}
      {(ex.status === 'pending' && !iAmSender) && (
        <div className="flex gap-2">
          <button className="btn-success btn-sm flex-1" disabled={busy} onClick={() => onAction(ex, 'accepted')}><CheckCircle2 size={14} /> Accept</button>
          <button className="btn-danger btn-sm flex-1" disabled={busy} onClick={() => onAction(ex, 'rejected')}><XCircle size={14} /> Reject</button>
        </div>
      )}
      {ex.status === 'accepted' && (
        <button className="btn-primary btn-sm w-full" disabled={busy} onClick={() => onAction(ex, 'completed')}><Trophy size={14} /> Mark completed</button>
      )}
    </article>
  );
}

function Column({ title, icon: Icon, accent, count, children }) {
  return (
    <section className="flex min-w-0 flex-col rounded-2xl bg-slate-100/70 p-3">
      <header className="mb-3 flex items-center gap-2 px-1">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${accent}`}><Icon size={15} /></span>
        <h2 className="font-heading text-sm">{title}</h2>
        <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-bold text-muted">{count}</span>
      </header>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

const ColumnEmpty = ({ children }) => (
  <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 px-3 py-6 text-center text-xs text-muted">{children}</p>
);

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [planningId, setPlanningId] = useState(null);

  const load = useCallback(() => api.dashboard(user.id).then(setData).catch((err) => { setError(err); toast.error(err); }), [user.id, toast]);
  useEffect(() => { load(); }, [load]);

  async function onPlan(ex) {
    setPlanningId(ex.id);
    setError(null);
    try {
      const res = await api.aiPlan(ex.id, user.id);
      if (res.fallback) toast.info(res.fallback);
      else toast.success('Your AI swap plan is ready');
      await load();
    } catch (err) {
      toast.error(err);
    } finally {
      setPlanningId(null);
    }
  }

  async function onAction(ex, status) {
    setBusyId(ex.id);
    setError(null);
    try {
      await api.setExchangeStatus(ex.id, status, user.id);
      toast.success({
        accepted: 'Swap accepted! Generating your plan…',
        rejected: 'Request declined.',
        completed: 'Swap completed — congratulations!',
      }[status]);
      await load();
    } catch (err) {
      toast.error(err);
      return;
    } finally {
      setBusyId(null);
    }
    // Accepting kicks off the AI swap plan.
    if (status === 'accepted') onPlan(ex);
  }

  const card = (ex) => (
    <ExchangeCard key={ex.id} ex={ex} me={user} onAction={onAction} onPlan={onPlan}
      busy={busyId === ex.id} generating={planningId === ex.id} />
  );

  const stats = data && [
    { label: 'Incoming requests', value: data.counts.incoming, icon: Inbox, cls: 'bg-amber-50 text-warning' },
    { label: 'Sent requests', value: data.counts.outgoing, icon: Send, cls: 'bg-orange-50 text-orange-500' },
    { label: 'Active swaps', value: data.counts.accepted, icon: Handshake, cls: 'bg-primary-soft text-primary' },
    { label: 'Completed', value: data.counts.completed, icon: Trophy, cls: 'bg-emerald-50 text-success' },
  ];
  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <>
      <PageHeader title="Exchange Dashboard" crumbs={['Dashboard']} subtitle="Track every swap — from request to completion." />
      <div className="container-page space-y-8 py-8">
        <ErrorBox error={error} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {!data ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 rounded-2xl!" />)
            : stats.map(({ label, value, icon: Icon, cls }) => (
              <div key={label} className="card flex items-center gap-3 p-4 sm:p-5">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${cls}`}><Icon size={20} /></span>
                <div><div className="font-display text-2xl font-bold leading-none">{value}</div><div className="mt-1 text-xs text-muted">{label}</div></div>
              </div>
            ))}
        </div>

        {!data ? (
          <div className="grid gap-4 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="space-y-3 rounded-2xl bg-slate-100/70 p-3"><Skeleton className="h-6 w-32" /><SkeletonCard /><SkeletonCard lines={2} /></div>)}</div>
        ) : total === 0 ? (
          <Empty icon={Handshake} title="No swaps yet" action={<Link to="/matches" className="btn-primary btn-sm">Find a match</Link>}>
            Your swap requests will show up here. Find a match and propose your first exchange!
          </Empty>
        ) : (
          <>
            <div className="grid items-start gap-4 lg:grid-cols-3">
              <Column title="Pending" icon={Clock} accent="bg-amber-100 text-amber-700" count={data.incoming.length + data.outgoing.length}>
                {data.incoming.length + data.outgoing.length === 0 && <ColumnEmpty>No pending requests. Browse the marketplace to send one!</ColumnEmpty>}
                {data.incoming.length > 0 && <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted">Needs your answer</div>}
                {data.incoming.map(card)}
                {data.outgoing.length > 0 && <div className="px-1 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted">Waiting on them</div>}
                {data.outgoing.map(card)}
              </Column>
              <Column title="Accepted" icon={Handshake} accent="bg-primary-soft text-primary" count={data.accepted.length}>
                {data.accepted.length === 0 ? <ColumnEmpty>Accepted swaps and their AI plans appear here.</ColumnEmpty> : data.accepted.map(card)}
              </Column>
              <Column title="Completed" icon={Trophy} accent="bg-emerald-100 text-emerald-700" count={data.completed.length}>
                {data.completed.length === 0 ? <ColumnEmpty>Finish a swap to earn your first trophy.</ColumnEmpty> : data.completed.map(card)}
              </Column>
            </div>
            {data.rejected.length > 0 && (
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
                  <XCircle size={15} /> Declined ({data.rejected.length}) <ChevronDown size={14} className="transition group-open:rotate-180" />
                </summary>
                <div className="mt-3 grid gap-4 opacity-80 md:grid-cols-2 lg:grid-cols-3">{data.rejected.map(card)}</div>
              </details>
            )}
          </>
        )}
      </div>
    </>
  );
}
