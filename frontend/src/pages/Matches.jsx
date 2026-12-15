import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { Avatar, Empty, ErrorBox, SkillBadge } from '../components/ui';
import ExchangeModal from '../components/ExchangeModal';

function ScoreRing({ score, mutual }) {
  return (
    <div className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full border-4 ${mutual ? 'border-emerald-500 text-emerald-700' : 'border-amber-400 text-amber-700'}`}>
      <span className="text-lg font-bold leading-none">{score}%</span>
      <span className="text-[10px] uppercase">match</span>
    </div>
  );
}

export default function Matches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => { api.matches(user.id).then(setMatches).catch(setError); }, [user]);

  if (error) return <ErrorBox error={error} />;
  if (!matches) return <p className="text-slate-500">Finding matches…</p>;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Your Matches</h1>
        <p className="text-sm text-slate-500">
          <b className="text-emerald-700">Mutual</b>: you can teach each other.{' '}
          <b className="text-amber-700">One-way</b>: only one side has what the other wants.
        </p>
      </div>
      {toast && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{toast}</p>}

      {matches.length === 0 ? (
        <Empty>No matches yet. <Link to="/profile" className="font-semibold text-indigo-600 underline">Add skills to your profile</Link> to find swap partners.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {matches.map((m) => {
            const mutual = m.matchType === 'mutual';
            return (
              <article key={m.student.id} className="card flex gap-4">
                <ScoreRing score={m.score} mutual={mutual} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Avatar student={m.student} size="sm" />
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold">{m.student.name}</h2>
                      <p className="truncate text-xs text-slate-500">{m.student.department} · {m.student.university}</p>
                    </div>
                    <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-semibold ${mutual ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {mutual ? '⇄ Mutual' : '→ One-way'}
                    </span>
                  </div>
                  {m.youTeach.length > 0 && (
                    <div className="text-sm"><span className="text-slate-500">You teach: </span>
                      <span className="inline-flex flex-wrap gap-1">{m.youTeach.map((s) => <SkillBadge key={s.name} skill={s} />)}</span></div>
                  )}
                  {m.youLearn.length > 0 && (
                    <div className="text-sm"><span className="text-slate-500">You learn: </span>
                      <span className="inline-flex flex-wrap gap-1">{m.youLearn.map((s) => <SkillBadge key={s.name} skill={s} />)}</span></div>
                  )}
                  <button className="btn-primary px-2 py-1 text-xs"
                    onClick={() => setModal({ target: m.student, teach: m.youTeach[0]?.name, learn: m.youLearn[0]?.name })}>
                    Propose swap
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modal && (
        <ExchangeModal target={modal.target} initialTeach={modal.teach} initialLearn={modal.learn} onClose={() => setModal(null)}
          onSent={(ex) => setToast(`Request sent to ${ex.to.name}.`)} />
      )}
    </div>
  );
}
