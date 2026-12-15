import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, BookOpen, Brain, CheckCircle2, Quote, Send, Sparkles, Target, Trophy, UserPlus, Users, Wand2 } from 'lucide-react';
import { api, EXCHANGES_CHANGED } from '../api';
import { useAuth } from '../auth';
import { CATEGORIES, CATEGORY_ICONS } from '../constants';
import { firstName, offerings, skillSummary, topMutualPair } from '../lib/skills';
import { useToast } from '../components/Toast';
import { useSwapRequest } from '../components/ExchangeModal';
import { MatchCard, SkillCard } from '../components/Cards';
import {
  Avatar, AvatarStack, Empty, ErrorBox, MatchRing, Reveal, SectionHeading, Skeleton, SkeletonGrid, SwapIcon,
} from '../components/ui';

// Recharts is heavy — load it only when the home page needs it.
const SkillGraph = lazy(() => import('../components/SkillGraph'));

function useHomeData(user) {
  const toast = useToast();
  const [data, setData] = useState({ students: null, exchanges: null, matches: null });
  const [error, setError] = useState(null);
  // Keep exchange-driven sections (banner, stories, stats) fresh after any swap action.
  useEffect(() => {
    const reload = () => api.exchanges().then((exchanges) => setData((d) => ({ ...d, exchanges }))).catch(() => {});
    window.addEventListener(EXCHANGES_CHANGED, reload);
    return () => window.removeEventListener(EXCHANGES_CHANGED, reload);
  }, []);
  useEffect(() => {
    let alive = true;
    Promise.all([api.students(), api.exchanges(), user ? api.matches(user.id) : Promise.resolve([])])
      .then(([students, exchanges, matches]) => alive && setData({ students, exchanges, matches }))
      .catch((err) => { if (alive) { setError(err); toast.error(err); } });
    return () => { alive = false; };
  }, [user, toast]);
  return { ...data, error };
}

// ---------- Best match banner (logged in) ----------

function BestMatchBanner({ user, matches, exchanges, onRequest }) {
  if (!user) return null;
  if (matches === null) return <div className="container-page pt-6"><Skeleton className="h-20 rounded-2xl!" /></div>;
  const best = matches[0];
  if (!best) {
    return (
      <div className="container-page pt-6">
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary-soft to-fuchsia-50 p-4 sm:p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary shadow-soft"><Target size={20} /></span>
          <div className="min-w-0 flex-1">
            <div className="font-heading text-base">No matches yet, {firstName(user)}</div>
            <p className="text-sm text-muted">Add one skill you teach and one you want to learn. It takes under a minute.</p>
          </div>
          <Link to="/onboarding" className="btn-primary btn-sm">Set up my skills <ArrowRight size={14} /></Link>
        </div>
      </div>
    );
  }
  const mutual = best.matchType === 'mutual';
  const open = exchanges?.find((e) => ['pending', 'accepted'].includes(e.status)
    && [e.fromId, e.toId].includes(user.id) && [e.fromId, e.toId].includes(best.student.id));
  return (
    <div className="container-page animate-fade-up pt-6">
      <div className="relative overflow-hidden rounded-2xl bg-brand p-4 text-white shadow-[0_12px_32px_rgba(91,76,245,0.3)] sm:p-5">
        <div className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="flex shrink-0 items-center">
            <Avatar student={user} size="md" ring className="bg-white" />
            <span className="z-10 -mx-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-primary"><ArrowLeftRight size={14} className="animate-swap" /></span>
            <Avatar student={best.student} size="md" ring className="bg-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide text-white/80 uppercase">
              Your best match <span className="rounded-full bg-white/20 px-2 py-0.5 normal-case">{best.score}% {mutual ? 'mutual' : 'one-way'}</span>
            </div>
            <div className="mt-0.5 font-heading text-lg text-white">{best.student.name}</div>
            <p className="text-sm text-white/85">
              {best.youTeach[0] && <>You teach <b>{best.youTeach[0].name}</b></>}
              {best.youTeach[0] && best.youLearn[0] && ' · '}
              {best.youLearn[0] && <>you learn <b>{best.youLearn[0].name}</b></>}
            </p>
          </div>
          {open ? (
            <Link to="/dashboard" className="btn w-full bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25 sm:w-auto">
              <CheckCircle2 size={15} /> {open.status === 'pending' ? (open.fromId === user.id ? 'Request sent' : 'Respond to request') : 'Swap in progress'} <ArrowRight size={14} />
            </Link>
          ) : (
            <button className="btn w-full bg-white text-primary shadow-soft hover:bg-primary-soft sm:w-auto" onClick={() => onRequest(best)}>
              <Send size={15} /> Request swap
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Hero ----------

function Person({ s, teaches, tilt }) {
  return (
    <div className={`card flex w-36 flex-col items-center p-4 text-center sm:w-44 ${tilt}`}>
      <Avatar student={s} size="xl" />
      <div className="mt-2 font-heading text-sm">{s.name}</div>
      <div className="text-[11px] text-muted">{s.university}</div>
      <div className="mt-2 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">Teaches {teaches[0]?.name}</div>
    </div>
  );
}

function HeroVisual({ pair, skillsCount, completedCount }) {
  if (!pair) return <Skeleton className="mx-auto h-80 w-full max-w-md rounded-3xl!" />;
  const { a, b, aTeaches, bTeaches, score } = pair;
  return (
    <div className="relative mx-auto flex h-[25rem] w-full max-w-lg items-center justify-center sm:h-[28rem]">
      <div className="absolute inset-6 rounded-[42%_58%_55%_45%/50%_45%_55%_50%] bg-gradient-to-br from-primary/25 via-orchid/15 to-accent/10 blur-2xl" />
      <div className="absolute inset-10 rounded-[46%_54%_40%_60%/55%_45%_55%_45%] bg-gradient-to-br from-primary-soft to-fuchsia-100" />
      {/* card stack */}
      <div className="absolute top-14 h-56 w-[19rem] rotate-6 rounded-3xl border border-white/60 bg-white/50 sm:w-[22rem]" />
      <div className="absolute top-12 h-60 w-[19rem] -rotate-3 rounded-3xl border border-white/70 bg-white/70 sm:w-[22rem]" />
      <div className="relative flex animate-float items-center gap-1">
        <Person s={a} teaches={aTeaches} tilt="-rotate-2" />
        <div className="z-10 -mx-5 flex flex-col items-center gap-2">
          <SwapIcon size={18} animated className="h-11 w-11" />
          <div className="rounded-full bg-white p-1 shadow-soft"><MatchRing score={score} size={64} /></div>
        </div>
        <Person s={b} teaches={bTeaches} tilt="rotate-2" />
      </div>
      {/* floating stats */}
      <div className="card absolute top-4 left-0 flex items-center gap-3 px-4 py-3 sm:-left-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary"><BookOpen size={20} /></span>
        <div><div className="font-display text-lg font-bold leading-none">+{skillsCount}</div><div className="text-xs text-muted">skills</div></div>
      </div>
      <div className="card absolute right-0 bottom-6 flex items-center gap-3 px-4 py-3 sm:-right-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-success"><Trophy size={20} /></span>
        <div><div className="font-display text-lg font-bold leading-none">+{completedCount}</div><div className="text-xs text-muted">swaps completed</div></div>
      </div>
    </div>
  );
}

function Hero({ user, students, pair, skillsCount, completedCount }) {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="container-page grid items-center gap-10 py-12 md:py-20 lg:grid-cols-2">
        <div className="animate-fade-up">
          <div className="inline-flex items-center gap-3 rounded-full border border-line bg-white py-1.5 pr-4 pl-1.5 shadow-soft">
            {students ? <AvatarStack students={students} size="xs" max={4} /> : <Skeleton className="h-6 w-20 rounded-full!" />}
            <span className="text-xs font-semibold text-ink">
              {students ? `${students.length} students swapping skills` : 'Students swapping skills'}
            </span>
          </div>
          <h1 className="mt-6 font-display text-5xl leading-[1.05] font-bold tracking-tight text-ink sm:text-6xl lg:text-7xl">
            Swap Skills,<br /><span className="text-gradient">Not Money</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Teach what you know, learn what you don&apos;t. SkillSwap pairs university students for free,
            time-for-time skill exchanges — from Python to graphic design.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={user ? '/matches' : '/login?mode=signup'} className="btn-primary px-7 py-3.5 text-base">
              Find my match <ArrowRight size={18} />
            </Link>
            <Link to="/marketplace" className="btn-outline px-7 py-3.5 text-base">Browse skills</Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {['100% free, forever', 'AI-powered matching', 'Verified university students'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-success" /> {t}</span>
            ))}
          </div>
        </div>
        <HeroVisual pair={pair} skillsCount={skillsCount} completedCount={completedCount} />
      </div>
    </section>
  );
}

// ---------- Skills ----------

function SkillsSection({ students, user, onRequest }) {
  const [tab, setTab] = useState('All');
  const summary = useMemo(() => (students ? skillSummary(students) : []), [students]);
  const chips = summary.filter((s) => tab === 'All' || s.category === tab);
  const cards = useMemo(() => {
    if (!students) return [];
    const list = offerings(students).filter((o) => tab === 'All' || o.skill.category === tab);
    // Show variety: one card per skill name first.
    const seen = new Set();
    return list.filter((o) => !seen.has(o.skill.name) && seen.add(o.skill.name)).slice(0, 8);
  }, [students, tab]);

  return (
    <section className="container-page py-16" id="skills">
      <Reveal>
        <SectionHeading
          title={<><span className="text-primary">All</span> the <span className="text-primary">skills</span> you need in one place</>}
          subtitle="From code to cameras — learn from fellow students who've already mastered it.">
          <Link to="/marketplace" className="btn-secondary btn-sm">View all <ArrowRight size={14} /></Link>
        </SectionHeading>
      </Reveal>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist">
        {['All', ...CATEGORIES].map((c) => {
          const Icon = CATEGORY_ICONS[c];
          return (
            <button key={c} role="tab" aria-selected={tab === c} onClick={() => setTab(c)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${tab === c ? 'border-transparent bg-ink text-white' : 'border-line bg-white text-ink hover:border-primary/40 hover:text-primary'}`}>
              {Icon && <Icon size={15} />} {c}
            </button>
          );
        })}
      </div>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {!students ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16 w-40 shrink-0 rounded-2xl!" />)
          : chips.map((s) => (
            <Link key={s.name} to={`/marketplace?q=${encodeURIComponent(s.name)}`}
              className="card shrink-0 px-4 py-3 transition hover:border-primary/40 hover:shadow-lift">
              <div className="text-sm font-semibold whitespace-nowrap">{s.name}</div>
              <div className="text-xs text-muted">{s.count} student{s.count === 1 ? '' : 's'}</div>
            </Link>
          ))}
      </div>

      <div className="mt-6">
        {!students ? <SkeletonGrid count={4} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" />
          : cards.length === 0 ? <Empty icon={BookOpen} title="No skills here yet">Be the first to offer a {tab} skill!</Empty>
            : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((o, i) => (
                  <Reveal key={o.key} delay={i * 50}>
                    <SkillCard skill={o.skill} student={o.student} isMe={o.student.id === user?.id} onRequest={onRequest} />
                  </Reveal>
                ))}
              </div>
            )}
      </div>
    </section>
  );
}

// ---------- Matches ----------

function MatchesSection({ user, matches, pair, onPropose }) {
  const loading = matches === null;
  return (
    <section className="bg-white py-16">
      <div className="container-page">
        <Reveal>
          <SectionHeading eyebrow="Smart matching" title="Your best matches"
            subtitle={user ? 'Students who want what you teach — and teach what you want.' : 'Here’s what a perfect mutual match looks like. Log in to see yours.'}>
            {user && <Link to="/matches" className="btn-secondary btn-sm">All matches <ArrowRight size={14} /></Link>}
          </SectionHeading>
        </Reveal>
        {loading ? <SkeletonGrid count={3} />
          : user ? (
            matches.length === 0 ? (
              <Empty icon={Users} title="No matches yet" action={<Link to="/onboarding" className="btn-primary btn-sm">Set up my skills <ArrowRight size={14} /></Link>}>
                Next step: add one skill you can teach and one you want to learn. Your swap partners appear instantly.
              </Empty>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {matches.slice(0, 3).map((m, i) => (
                  <Reveal key={m.student.id} delay={i * 80}><MatchCard me={user} match={m} onPropose={onPropose} /></Reveal>
                ))}
              </div>
            )
          ) : pair && (
            <div className="grid items-center gap-6 md:grid-cols-2">
              <Reveal>
                <MatchCard me={pair.a} meLabel={`${firstName(pair.a)} teaches`} match={{ student: pair.b, matchType: 'mutual', score: pair.score, youTeach: pair.aTeaches, youLearn: pair.bTeaches }} />
              </Reveal>
              <Reveal delay={100} className="space-y-4">
                <h3 className="font-heading text-xl">{firstName(pair.a)} teaches {pair.aTeaches[0].name}. {firstName(pair.b)} teaches {pair.bTeaches[0].name}.</h3>
                <p className="text-muted">Both get what they need — no fees, no tutors, just two students helping each other grow. Our matching engine finds these pairs for you automatically.</p>
                <Link to="/login?mode=signup" className="btn-primary"><UserPlus size={16} /> Find my match</Link>
              </Reveal>
            </div>
          )}
      </div>
    </section>
  );
}

// ---------- Goals / features ----------

const FEATURES = [
  { key: 'match', label: 'Smart matching', icon: Target,
    title: 'Mutual matches, ranked for you',
    text: 'We compare what you teach with what others want — and the other way round. Mutual matches score 100% so you always see the swaps where both sides win.',
    points: ['Mutual and one-way matches', 'Exact skills that swap, shown up-front', 'Updated the moment you edit your profile'] },
  { key: 'plan', label: 'AI swap plans', icon: Wand2,
    title: 'A 4-week plan for every swap',
    text: 'As soon as a swap is accepted, our AI drafts a week-by-week plan with a session in each direction, from basics to a small final project.',
    points: ['Balanced sessions both ways', 'Regenerate any time', 'SkillBot answers in English or Roman Urdu'] },
  { key: 'insight', label: 'Skill insights', icon: Brain,
    title: 'See where you stand',
    text: 'Your skill graph shows what you can teach, what you want to learn, and how many students are looking for your skills right now.',
    points: ['Teach vs. learn radar', 'Demand for your skills', 'AI skill suggestions from your bio'] },
];

function GoalsSection({ user, students }) {
  const [active, setActive] = useState(FEATURES[0].key);
  const f = FEATURES.find((x) => x.key === active);
  return (
    <section className="container-page py-16" id="how-it-works">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <SectionHeading eyebrow="How it works" title={<>Learning focused on <span className="text-gradient">your goals</span></>} />
          <div className="flex flex-wrap gap-2" role="tablist">
            {FEATURES.map(({ key, label, icon: Icon }) => (
              <button key={key} role="tab" aria-selected={active === key} onClick={() => setActive(key)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${active === key ? 'bg-brand text-white shadow-[0_6px_20px_rgba(91,76,245,0.3)]' : 'bg-white text-ink ring-1 ring-line hover:text-primary'}`}>
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
          <div key={f.key} className="mt-6 animate-fade-up">
            <h3 className="font-heading text-xl">{f.title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{f.text}</p>
            <ul className="mt-4 space-y-2">
              {f.points.map((p) => <li key={p} className="flex items-center gap-2 text-sm"><CheckCircle2 size={17} className="text-success" /> {p}</li>)}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={120} className="relative">
          <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-primary/15 to-orchid/10 blur-xl" />
          <div className="relative animate-float">
            {students ? (
              <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl!" />}><SkillGraph user={user} students={students} /></Suspense>
            ) : <Skeleton className="h-96 w-full rounded-2xl!" />}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ---------- Stories ----------

function StoriesSection({ exchanges }) {
  const completed = exchanges?.filter((e) => e.status === 'completed' && e.from && e.to).slice(0, 6);
  return (
    <section className="bg-white py-16" id="stories">
      <div className="container-page">
        <Reveal><SectionHeading eyebrow="Success stories" title="Recent successful swaps" subtitle="Real exchanges completed on SkillSwap." /></Reveal>
        {!exchanges ? <SkeletonGrid count={3} />
          : completed.length === 0 ? (
            <Empty icon={Trophy} title="The first success story could be yours" action={<Link to="/marketplace" className="btn-primary btn-sm">Start a swap</Link>}>
              Complete a swap and it will show up here for everyone to celebrate.
            </Empty>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {completed.map((ex, i) => (
                <Reveal key={ex.id} delay={i * 80}>
                  <article className="card lift flex h-full flex-col p-6">
                    <Quote size={28} className="text-primary/20" />
                    <p className="mt-2 font-heading text-lg leading-snug">
                      {firstName(ex.from)} learned <span className="text-primary">{ex.requestedSkill}</span> from {firstName(ex.to)}
                    </p>
                    <p className="mt-1 text-sm text-muted">…and taught {ex.offeredSkill} in return.</p>
                    {ex.message && <p className="mt-3 text-sm italic text-muted">“{ex.message}”</p>}
                    <div className="mt-auto flex items-center justify-between pt-5">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2"><Avatar student={ex.from} size="sm" ring /><Avatar student={ex.to} size="sm" ring /></div>
                        <span className="text-xs text-muted">{new Date(ex.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      </div>
                      <span className="pill bg-emerald-50 text-emerald-700"><CheckCircle2 size={12} /> Swap completed</span>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
      </div>
    </section>
  );
}

function CtaBand({ user }) {
  return (
    <section className="container-page pt-16">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-soft via-white to-fuchsia-50 px-6 py-14 text-center ring-1 ring-line sm:px-12">
          <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-orchid/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-primary/15 blur-3xl" />
          <Sparkles className="mx-auto text-primary" size={28} />
          <h2 className="mt-3 font-heading text-3xl sm:text-4xl">Your next skill is <span className="text-gradient">one swap away</span></h2>
          <p className="mx-auto mt-3 max-w-lg text-muted">Join students across Pakistan who learn by teaching. It&apos;s free — forever.</p>
          <Link to={user ? '/matches' : '/login?mode=signup'} className="btn-primary mt-7 px-8 py-3.5 text-base">Get started <ArrowRight size={18} /></Link>
        </div>
      </Reveal>
    </section>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { students, exchanges, matches, error } = useHomeData(user);
  const [request, modal] = useSwapRequest();

  // Hero pair: the user's best mutual match, else the best mutual pair on the platform.
  const pair = useMemo(() => {
    if (!students || matches === null) return null;
    const m = user && matches.find((x) => x.matchType === 'mutual');
    if (m) return { a: user, b: m.student, aTeaches: m.youTeach, bTeaches: m.youLearn, score: m.score };
    const p = topMutualPair(students);
    return p && { ...p, score: 100 };
  }, [students, matches, user]);

  const skillsCount = students ? skillSummary(students).length : 0;
  const completedCount = exchanges ? exchanges.filter((e) => e.status === 'completed').length : 0;

  const onRequestSkill = (student, skill) => request(student, { learn: skill.name });
  const onPropose = (m) => request(m.student, { teach: m.youTeach[0]?.name, learn: m.youLearn[0]?.name });

  return (
    <>
      <BestMatchBanner user={user} matches={matches} exchanges={exchanges} onRequest={onPropose} />
      <Hero user={user} students={students} pair={pair} skillsCount={skillsCount} completedCount={completedCount} />
      {error && <div className="container-page"><ErrorBox error={error} /></div>}
      <SkillsSection students={students} user={user} onRequest={onRequestSkill} />
      <MatchesSection user={user} matches={matches} pair={pair} onPropose={onPropose} />
      <GoalsSection user={user} students={students} />
      <StoriesSection exchanges={exchanges} />
      <CtaBand user={user} />
      {modal}
    </>
  );
}
