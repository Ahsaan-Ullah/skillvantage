import { useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, SearchX, TrendingUp } from 'lucide-react';
import { CATEGORY_ICONS } from '../constants';
import { norm, skillSummary } from '../lib/skills';
import { useStudents } from '../lib/useStudents';
import { Avatar } from './ui';

/** Navbar search with instant skill + student suggestions and keyboard navigation. */
export default function GlobalSearch({ className = '', onDone }) {
  const navigate = useNavigate();
  const { students } = useStudents();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const blurTimer = useRef(null);

  const { skills, people } = useMemo(() => {
    if (!students) return { skills: [], people: [] };
    const text = norm(q);
    const summary = skillSummary(students);
    if (!text) return { skills: summary.slice(0, 5), people: [] };
    return {
      skills: summary.filter((s) => norm(s.name).includes(text) || norm(s.category).includes(text)).slice(0, 5),
      people: students.filter((s) => norm(s.name).includes(text) || norm(s.university || '').includes(text)
        || s.offeredSkills.some((k) => norm(k.name).includes(text))).slice(0, 4),
    };
  }, [students, q]);

  const items = [
    ...skills.map((s) => ({ key: `s:${s.name}`, to: `/marketplace?q=${encodeURIComponent(s.name)}` })),
    ...people.map((p) => ({ key: `p:${p.id}`, to: `/marketplace?q=${encodeURIComponent(p.name)}` })),
  ];

  function go(to) {
    navigate(to);
    setQ('');
    setOpen(false);
    setActive(-1);
    onDone?.();
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === 'Escape') { setOpen(false); setActive(-1); }
  }

  function submit(e) {
    e.preventDefault();
    if (active >= 0 && items[active]) go(items[active].to);
    else go(`/marketplace${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  }

  const itemCls = (i) => `flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${active === i ? 'bg-primary-soft text-primary' : 'hover:bg-page'}`;

  return (
    <form role="search" onSubmit={submit} className={`relative ${className}`}
      onFocus={() => { clearTimeout(blurTimer.current); setOpen(true); }}
      onBlur={() => { blurTimer.current = setTimeout(() => setOpen(false), 120); }}>
      <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setActive(-1); setOpen(true); }} onKeyDown={onKeyDown}
        placeholder="What do you want to learn?" aria-label="Search skills and students" maxLength={60}
        role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        className="w-full rounded-full border border-line bg-page py-2.5 pr-4 pl-10 text-sm transition placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 focus:outline-none" />

      {open && students && (
        <div id={listId} role="listbox" className="absolute top-12 right-0 left-0 z-50 max-h-[70vh] animate-fade-up overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-lift">
          {skills.length > 0 && (
            <>
              <div className="flex items-center gap-1.5 px-3 pt-1 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                {q.trim() ? 'Skills' : <><TrendingUp size={12} /> Popular skills</>}
              </div>
              {skills.map((s, i) => {
                const Icon = CATEGORY_ICONS[s.category];
                return (
                  <button type="button" key={s.name} id={`${listId}-${i}`} role="option" aria-selected={active === i}
                    onMouseDown={(e) => e.preventDefault()} onClick={() => go(items[i].to)} className={itemCls(i)}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">{Icon && <Icon size={15} />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">{s.name}</span>
                      <span className="text-xs text-muted">{s.category} · {s.count} student{s.count === 1 ? '' : 's'}</span>
                    </span>
                  </button>
                );
              })}
            </>
          )}
          {people.length > 0 && (
            <>
              <div className="px-3 pt-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">Students</div>
              {people.map((p, j) => {
                const i = skills.length + j;
                return (
                  <button type="button" key={p.id} id={`${listId}-${i}`} role="option" aria-selected={active === i}
                    onMouseDown={(e) => e.preventDefault()} onClick={() => go(items[i].to)} className={itemCls(i)}>
                    <Avatar student={p} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">{p.name}</span>
                      <span className="block truncate text-xs text-muted">Teaches {p.offeredSkills.map((k) => k.name).join(', ') || '—'}</span>
                    </span>
                  </button>
                );
              })}
            </>
          )}
          {q.trim() && items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-3 py-5 text-center text-sm text-muted">
              <SearchX size={20} />
              No skills or students match “{q.trim()}”.
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go('/marketplace')} className="btn-outline btn-sm">Browse all skills</button>
            </div>
          )}
          {q.trim() && items.length > 0 && (
            <button type="submit" onMouseDown={(e) => e.preventDefault()} className="mt-1 flex w-full items-center justify-center gap-1 rounded-xl border-t border-line px-3 py-2 text-xs font-semibold text-primary hover:bg-page">
              See all results for “{q.trim()}” <ArrowRight size={13} />
            </button>
          )}
        </div>
      )}
    </form>
  );
}
