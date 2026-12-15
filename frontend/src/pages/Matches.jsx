import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Users } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../components/Toast';
import { useSwapRequest } from '../components/ExchangeModal';
import { MatchCard } from '../components/Cards';
import { Empty, ErrorBox, PageHeader, Reveal, SkeletonGrid } from '../components/ui';

const TABS = [
  { key: 'all', label: 'All matches' },
  { key: 'mutual', label: 'Mutual' },
  { key: 'one-way', label: 'One-way' },
];

export default function Matches() {
  const { user } = useAuth();
  const toast = useToast();
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('all');
  const [request, modal] = useSwapRequest();

  useEffect(() => {
    api.matches(user.id).then(setMatches).catch((err) => { setError(err); toast.error(err); });
  }, [user, toast]);

  const shown = (matches || []).filter((m) => tab === 'all' || m.matchType === tab);
  const count = (k) => (matches || []).filter((m) => k === 'all' || m.matchType === k).length;

  return (
    <>
      <PageHeader title="Your Matches" crumbs={['Matches']}
        subtitle="Mutual matches can teach each other. One-way matches have what only one side wants." />
      <div className="container-page py-8">
        <div className="mb-6 flex flex-wrap gap-2" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.key ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-line hover:text-primary'}`}>
              {t.key === 'mutual' && <Sparkles size={13} className="mr-1 inline" />}{t.label}
              {matches && <span className="ml-1.5 opacity-60">{count(t.key)}</span>}
            </button>
          ))}
        </div>

        <ErrorBox error={error} />
        {!matches && !error ? <SkeletonGrid count={4} className="grid gap-5 md:grid-cols-2" />
          : shown.length === 0 ? (
            <Empty icon={Users} title={matches?.length ? `No ${tab} matches` : 'No matches yet'}
              action={<Link to="/profile" className="btn-primary btn-sm">Update my skills</Link>}>
              Add more skills you can teach and want to learn — new matches appear instantly.
            </Empty>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {shown.map((m, i) => (
                <Reveal key={m.student.id} delay={(i % 4) * 60}>
                  <MatchCard me={user} match={m} onPropose={(x) => request(x.student, { teach: x.youTeach[0]?.name, learn: x.youLearn[0]?.name })} />
                </Reveal>
              ))}
            </div>
          )}
      </div>
      {modal}
    </>
  );
}
