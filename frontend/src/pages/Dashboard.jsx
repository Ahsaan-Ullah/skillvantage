import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, CheckCircle2, ChevronDown, Clock, Handshake, Hourglass, Inbox, Lightbulb, RefreshCw, Search, Send, Trophy, Users, Wand2, X, XCircle,
} from 'lucide-react';
import { api, EXCHANGES_CHANGED } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../components/Toast';
import { useExchangeActions } from '../lib/useExchangeActions';
import { AIBadge, Avatar, Empty, ErrorBox, PageHeader, Skeleton, SkeletonCard, StatusBadge } from '../components/ui';

const STEPS = ['Requested', 'Accepted', 'In progress', 'Completed'];

/** How far along an exchange is: number of finished steps (0-4). */
function progress(ex) {
  if (ex.status === 'completed') return 4;
  if (ex.status === 'accepted') return ex.aiPlan?.weeks ? 3 : 2;
  return 1; // pending / rejected: only "Requested" is done
}

function StatusStepper({ ex }) {
  const done = progress(ex);
  const rejected = ex.status === 'rejected';
  return (
    <ol className="flex items-start" aria-label="Exchange progress">
      {STEPS.map((label, i) => {
        const isDone = i < done;
        const isCurrent = i === done && !rejected;
        const isRejected = rejected && i === 1;
        const text = isRejected ? 'Declined' : label;
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span className={`absolute top-3 right-1/2 h-0.5 w-full ${i < done ? 'bg-success' : 'bg-line'}`} aria-hidden />
            )}
            <span className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ring-4 ring-white ${
              isRejected ? 'bg-red-500 text-white'
                : isDone ? 'bg-success text-white'
                  : isCurrent ? 'bg-brand text-white shadow-[0_0_0_4px_rgba(91,76,245,0.15)]'
                    : 'bg-slate-100 text-muted'}`}>
              {isRejected ? <X size={12} strokeWidth={3} /> : isDone ? <Check size={12} strokeWidth={3} /> : i + 1}
            </span>
            <span className={`mt-1 text-[10px] leading-tight font-semibold ${isRejected ? 'text-red-600' : isDone ? 'text-success' : isCurrent ? 'text-primary' : 'text-muted'}`}>
              {text}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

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
      {plan.tips?.length > 0 && (
        <p className="mt-3 flex gap-1.5 rounded-lg bg-white p-2 text-xs text-muted"><Lightbulb size={14} className="mt-px shrink-0 text-warning" /> {plan.tips.join(' · ')}</p>
      )}
      <button className="btn-secondary btn-sm mt-3" disabled={generating} onClick={onRegenerate}>
        <RefreshCw size={13} className={generating ? 'animate-spin' : ''} /> {generating ? 'Generating…' : 'Regenerate'} <AIBadge />
      </button>
    </details>
  );
}

/** The single most useful next step for this card, rendered as the highlighted button. */
function NextAction({ ex, me, onAction, onPlan, busy, generating }) {
  const iAmSender = ex.fromId === me.id;
  const other = iAmSender ? ex.to : ex.from;
  if (ex.status === 'pending' && !iAmSender) {
    return (
      <div className="flex gap-2">
        <button className="btn-primary btn-sm flex-[2] ring-4 ring-primary/15" disabled={busy} onClick={() => onAction(ex, 'accepted')}>
          <CheckCircle2 size={14} /> Accept swap
        </button>
        <button className="btn-danger btn-sm flex-1" disabled={busy} onClick={() => onAction(ex, 'rejected')}><XCircle size={14} /> Reject</button>
      </div>
    );
  }
  if (ex.status === 'pending') {
    return <p className="flex items-center justify-center gap-1.5 rounded-full bg-page py-2 text-xs font-medium text-muted"><Hourglass size={13} /> Waiting for {other?.name.split(' ')[0]} to accept</p>;
  }
  if (ex.status === 'accepted' && !ex.aiPlan?.weeks) {
    return (
      <div className="flex gap-2">
        <button className="btn-primary btn-sm flex-[2] ring-4 ring-primary/15" disabled={generating} onClick={() => onPlan(ex)}>
          <Wand2 size={14} className={generating ? 'animate-pulse' : ''} /> {generating ? 'Drafting plan…' : 'Start: get AI plan'}
        </button>
        <button className="btn-secondary btn-sm flex-1" disabled={busy} onClick={() => onAction(ex, 'completed')}><Trophy size={14} /> Complete</button>
      </div>
    );
  }
  if (ex.status === 'accepted') {
    return (
      <button className="btn-primary btn-sm w-full ring-4 ring-primary/15" disabled={busy} onClick={() => onAction(ex, 'completed')}>
        <Trophy size={14} /> Mark completed
      </button>
    );
  }
  return null;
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
      <StatusStepper ex={ex} />
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-emerald-50 p-2"><div className="font-semibold text-emerald-700">You teach</div><div className="mt-0.5 font-medium text-ink">{iTeach}</div></div>
        <div className="rounded-lg bg-primary-soft p-2"><div className="font-semibold text-primary">You learn</div><div className="mt-0.5 font-medium text-ink">{iLearn}</div></div>
      </div>
      {ex.message && <p className="rounded-lg bg-page p-2.5 text-xs italic text-muted">“{ex.message}”</p>}
      {ex.aiPlan?.weeks && <SwapPlan plan={ex.aiPlan} me={me} generating={generating} onRegenerate={() => onPlan(ex)} />}
      {generating && !ex.aiPlan?.weeks && (
        <div className="space-y-2 rounded-xl border border-primary/15 bg-primary-soft/40 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary"><Wand2 size={14} className="animate-pulse" /> Drafting your swap plan… <AIBadge /></div>
          <Skeleton className="h-2.5 w-full" /><Skeleton className="h-2.5 w-4/5" /><Skeleton className="h-2.5 w-3/5" />
        </div>
      )}
      <NextAction ex={ex} me={me} onAction={onAction} onPlan={onPlan} busy={busy} generating={generating} />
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

/** Column empty state that tells the user exactly what to do next. */
function ColumnEmpty({ icon: Icon, text, to, cta }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-6 text-center">
      <Icon size={20} className="text-muted" />
      <p className="text-xs text-muted">{text}</p>
      {to && <Link to={to} className="btn-outline btn-sm">{cta} <ArrowRight size={13} /></Link>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const { act, plan, busyId, planningId } = useExchangeActions();

  const load = useCallback(() => api.dashboard(user.id).then(setData).catch((err) => { setError(err); toast.error(err); }), [user.id, toast]);
  useEffect(() => {
    load();
    window.addEventListener(EXCHANGES_CHANGED, load);
    return () => window.removeEventListener(EXCHANGES_CHANGED, load);
  }, [load]);

  const card = (ex) => (
    <ExchangeCard key={ex.id} ex={ex} me={user} onAction={act} onPlan={plan}
      busy={busyId === ex.id} generating={planningId === ex.id} />
  );

  const stats = data && [
    { label: 'Incoming requests', value: data.counts.incoming, icon: Inbox, cls: 'bg-amber-50 text-warning' },
    { label: 'Sent requests', value: data.counts.outgoing, icon: Send, cls: 'bg-orange-50 text-orange-500' },
    { label: 'Active swaps', value: data.counts.accepted, icon: Handshake, cls: 'bg-primary-soft text-primary' },
    { label: 'Completed', value: data.counts.completed, icon: Trophy, cls: 'bg-emerald-50 text-success' },
  ];
  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;
  const hasSkills = user.offeredSkills.length > 0 && user.desiredSkills.length > 0;

  return (
    <>
      <PageHeader title="Exchange Dashboard" crumbs={['Dashboard']} subtitle="Track every swap from request to completion." />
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
          hasSkills ? (
            <Empty icon={Handshake} title="No swaps yet" action={<Link to="/matches" className="btn-primary btn-sm"><Users size={14} /> See my matches</Link>}>
              Your next step: open your matches and tap <b>Propose swap</b> on your best one. It takes one click.
            </Empty>
          ) : (
            <Empty icon={Handshake} title="Add your skills to start swapping" action={<Link to="/onboarding" className="btn-primary btn-sm">Set up my skills <ArrowRight size={14} /></Link>}>
              Tell us one skill you can teach and one you want to learn. We&apos;ll find your matches instantly.
            </Empty>
          )
        ) : (
          <>
            <div className="grid items-start gap-4 lg:grid-cols-3">
              <Column title="Pending" icon={Clock} accent="bg-amber-100 text-amber-700" count={data.incoming.length + data.outgoing.length}>
                {data.incoming.length + data.outgoing.length === 0 && (
                  <ColumnEmpty icon={Search} text="No pending requests. Send one to your best match to get started." to="/matches" cta="Find a match" />
                )}
                {data.incoming.length > 0 && <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted">Needs your answer</div>}
                {data.incoming.map(card)}
                {data.outgoing.length > 0 && <div className="px-1 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted">Waiting on them</div>}
                {data.outgoing.map(card)}
              </Column>
              <Column title="Accepted" icon={Handshake} accent="bg-primary-soft text-primary" count={data.accepted.length}>
                {data.accepted.length === 0 ? (
                  data.incoming.length > 0
                    ? <ColumnEmpty icon={Inbox} text={`You have ${data.incoming.length} request${data.incoming.length === 1 ? '' : 's'} waiting. Accept one in Pending to start swapping.`} />
                    : <ColumnEmpty icon={Handshake} text="Accepted swaps and their AI plans appear here. Browse skills to propose a new one." to="/marketplace" cta="Browse skills" />
                ) : data.accepted.map(card)}
              </Column>
              <Column title="Completed" icon={Trophy} accent="bg-emerald-100 text-emerald-700" count={data.completed.length}>
                {data.completed.length === 0 ? (
                  data.accepted.length > 0
                    ? <ColumnEmpty icon={Trophy} text="Finished your sessions? Tap Mark completed on an active swap to move it here." />
                    : <ColumnEmpty icon={Trophy} text="Completed swaps show up here. Get one accepted first." />
                ) : data.completed.map(card)}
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
