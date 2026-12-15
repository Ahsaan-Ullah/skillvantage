import { CheckCircle2, Sparkles } from 'lucide-react';
import { Avatar, CategoryBadge, MatchRing, SkillBadge, SwapIcon } from './ui';
import { firstName } from '../lib/skills';

/** A single teachable skill offered by one student. */
export function SkillCard({ skill, student, isMe, onRequest }) {
  const wants = student.desiredSkills.map((s) => s.name);
  return (
    <article className="card lift flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-2">
        <CategoryBadge category={skill.category} />
        <span className="pill bg-emerald-50 text-emerald-700"><CheckCircle2 size={12} /> Free swap</span>
      </div>
      <h3 className="mt-3 font-heading text-lg leading-snug">{skill.name}</h3>
      <div className="mt-3 flex items-center gap-2.5">
        <Avatar student={student} size="sm" />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{student.name}{isMe && <span className="font-normal text-muted"> (you)</span>}</div>
          <div className="truncate text-xs text-muted">{skill.level} · {student.university}</div>
        </div>
      </div>
      <p className="mt-3 line-clamp-1 text-xs text-muted">
        <span className="font-semibold text-ink/70">Wants:</span> {wants.length ? wants.join(', ') : '—'}
      </p>
      <div className="mt-auto pt-4">
        {isMe ? (
          <div className="rounded-full bg-page py-2 text-center text-xs font-medium text-muted">This is your skill</div>
        ) : (
          <button className="btn-outline btn-sm w-full" onClick={() => onRequest(student, skill)}>Request swap</button>
        )}
      </div>
    </article>
  );
}

/** Match from GET /api/matches/:userId, rendered for `me`. */
/** `meLabel` overrides "You teach" when the card shows someone else's match (e.g. the logged-out demo). */
export function MatchCard({ me, match, onPropose, compact = false, meLabel = 'You teach' }) {
  const mutual = match.matchType === 'mutual';
  const other = match.student;
  return (
    <article className="card lift flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="flex shrink-0 items-center">
          <Avatar student={me} size="sm" ring className="sm:h-11 sm:w-11" />
          <SwapIcon size={13} animated className="z-10 -mx-2 h-7 w-7 sm:h-8 sm:w-8" />
          <Avatar student={other} size="sm" ring className="sm:h-11 sm:w-11" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-heading text-base">{other.name}</h3>
          <p className="truncate text-xs text-muted">{other.department} · {other.university}</p>
          <span className={`pill mt-1.5 ${mutual ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
            {mutual ? <><Sparkles size={11} /> Mutual match</> : 'One-way match'}
          </span>
        </div>
        <MatchRing score={match.score} mutual={mutual} size={compact ? 52 : 60} />
      </div>
      <div className="grid gap-2 rounded-xl bg-page p-3 text-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-24 shrink-0 truncate text-xs font-semibold text-muted">{meLabel}</span>
          {match.youTeach.length ? match.youTeach.map((s) => <SkillBadge key={s.name} skill={s} />) : <span className="text-xs text-muted">—</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-24 shrink-0 truncate text-xs font-semibold text-muted">{firstName(other)} teaches</span>
          {match.youLearn.length ? match.youLearn.map((s) => <SkillBadge key={s.name} skill={s} />) : <span className="text-xs text-muted">—</span>}
        </div>
      </div>
      {onPropose && (
        <button className="btn-primary btn-sm self-start" onClick={() => onPropose(match)}>Propose swap</button>
      )}
    </article>
  );
}
