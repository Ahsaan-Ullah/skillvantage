import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, SearchX, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import { CATEGORIES, CATEGORY_ICONS, LEVELS } from '../constants';
import { norm, offerings } from '../lib/skills';
import { useToast } from '../components/Toast';
import { useSwapRequest } from '../components/ExchangeModal';
import { SkillCard } from '../components/Cards';
import { Empty, ErrorBox, PageHeader, Reveal, SkeletonGrid } from '../components/ui';

function FilterGroup({ title, options, value, onChange, counts, icons }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{title}</h3>
      <div className="space-y-1">
        {['', ...options].map((opt) => {
          const Icon = icons?.[opt];
          const active = value === opt;
          return (
            <button key={opt || 'all'} onClick={() => onChange(opt)} aria-pressed={active}
              className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${active ? 'bg-primary-soft font-semibold text-primary' : 'text-ink/80 hover:bg-page'}`}>
              {Icon && <Icon size={15} className={active ? 'text-primary' : 'text-muted'} />}
              <span className="flex-1">{opt || `All ${title.toLowerCase()}`}</span>
              {counts && <span className="text-xs text-muted">{opt ? counts[opt] || 0 : counts._all}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Marketplace() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [students, setStudents] = useState(null);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [request, modal] = useSwapRequest();

  const q = params.get('q') || '';
  const category = CATEGORIES.includes(params.get('category')) ? params.get('category') : '';
  const level = LEVELS.includes(params.get('level')) ? params.get('level') : '';

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    api.students().then(setStudents).catch((err) => { setError(err); toast.error(err); });
  }, [toast]);

  const all = useMemo(() => (students ? offerings(students) : []), [students]);
  const results = useMemo(() => {
    const text = norm(q);
    return all
      .filter((o) => !category || o.skill.category === category)
      .filter((o) => !level || o.skill.level === level)
      .filter((o) => !text || norm(o.skill.name).includes(text) || norm(o.student.name).includes(text));
  }, [all, q, category, level]);

  const categoryCounts = useMemo(() => {
    const c = { _all: all.length };
    all.forEach((o) => { c[o.skill.category] = (c[o.skill.category] || 0) + 1; });
    return c;
  }, [all]);

  const wanted = new Set((user?.desiredSkills || []).map((s) => norm(s.name)));
  const sorted = [...results].sort((a, b) => wanted.has(norm(b.skill.name)) - wanted.has(norm(a.skill.name)));
  const activeFilters = [q && ['q', `“${q}”`], category && ['category', category], level && ['level', level]].filter(Boolean);

  const sidebar = (
    <div className="space-y-6">
      <FilterGroup title="Categories" options={CATEGORIES} value={category} onChange={(v) => setParam('category', v)} counts={categoryCounts} icons={CATEGORY_ICONS} />
      <FilterGroup title="Levels" options={LEVELS} value={level} onChange={(v) => setParam('level', v)} />
    </div>
  );

  return (
    <>
      <PageHeader title="Skill Marketplace" crumbs={['Marketplace']}
        subtitle="Browse what fellow students can teach. Every swap is time-for-time — always free.">
        <form className="relative w-full sm:w-80" onSubmit={(e) => e.preventDefault()} role="search">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input className="input rounded-full! pl-10" placeholder="Search skills or students…" value={q}
            onChange={(e) => setParam('q', e.target.value)} aria-label="Search skills or students" maxLength={60} />
        </form>
      </PageHeader>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-5">
            <h2 className="mb-4 flex items-center gap-2 font-heading text-base"><Filter size={16} /> Filters</h2>
            {sidebar}
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <button className="btn-secondary btn-sm lg:hidden" onClick={() => setFiltersOpen(true)}><Filter size={14} /> Filters</button>
            <span className="text-sm text-muted">{students ? `${results.length} skill${results.length === 1 ? '' : 's'} found` : 'Loading skills…'}</span>
            {activeFilters.map(([key, label]) => (
              <button key={key} onClick={() => setParam(key, '')} className="pill bg-primary-soft py-1 text-primary hover:bg-primary/15">
                {label} <X size={12} />
              </button>
            ))}
            {activeFilters.length > 1 && <button onClick={() => setParams({}, { replace: true })} className="text-xs font-semibold text-muted hover:text-primary">Clear all</button>}
          </div>

          <ErrorBox error={error} />
          {!students && !error ? <SkeletonGrid count={6} />
            : results.length === 0 ? (
              <Empty icon={SearchX} title="No skills match your filters"
                action={<button className="btn-primary btn-sm" onClick={() => setParams({}, { replace: true })}><RotateCcw size={14} /> Reset filters</button>}>
                Try a different search or category — or ask SkillBot who can teach you.
              </Empty>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {sorted.map((o, i) => (
                  <Reveal key={o.key} delay={(i % 6) * 40}>
                    <SkillCard skill={o.skill} student={o.student} isMe={o.student.id === user?.id}
                      onRequest={(student, skill) => request(student, {
                        learn: skill.name,
                        teach: user?.offeredSkills.find((s) => student.desiredSkills.some((d) => norm(d.name) === norm(s.name)))?.name,
                      })} />
                  </Reveal>
                ))}
              </div>
            )}
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm lg:hidden" onClick={() => setFiltersOpen(false)}>
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] animate-fade-up overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-heading text-base"><Filter size={16} /> Filters</h2>
              <button onClick={() => setFiltersOpen(false)} className="rounded-full p-1.5 hover:bg-page" aria-label="Close filters"><X size={18} /></button>
            </div>
            {sidebar}
            <button className="btn-primary mt-6 w-full" onClick={() => setFiltersOpen(false)}>Show {results.length} results</button>
          </div>
        </div>
      )}
      {modal}
    </>
  );
}
