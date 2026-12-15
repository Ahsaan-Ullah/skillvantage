import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { CATEGORIES, CATEGORY_STYLES, LEVELS } from '../constants';
import { Avatar, Empty, ErrorBox } from '../components/ui';
import ExchangeModal from '../components/ExchangeModal';

/** Groups every offered skill across students: one card per skill, listing who offers it. */
function buildSkillIndex(students) {
  const map = new Map();
  for (const s of students) {
    for (const skill of s.offeredSkills) {
      const key = skill.name.trim().toLowerCase();
      if (!map.has(key)) map.set(key, { name: skill.name, category: skill.category, offerers: [] });
      map.get(key).offerers.push({ student: s, level: skill.level });
    }
  }
  return [...map.values()].sort((a, b) => b.offerers.length - a.offerers.length || a.name.localeCompare(b.name));
}

export default function Marketplace() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => { api.students().then(setStudents).catch(setError); }, []);

  const skills = useMemo(() => {
    const text = q.trim().toLowerCase();
    return buildSkillIndex(students)
      .filter((s) => !category || s.category === category)
      .filter((s) => !text || s.name.toLowerCase().includes(text) || s.offerers.some((o) => o.student.name.toLowerCase().includes(text)))
      .map((s) => ({ ...s, offerers: level ? s.offerers.filter((o) => o.level === level) : s.offerers }))
      .filter((s) => s.offerers.length > 0);
  }, [students, q, category, level]);

  const wanted = new Set(user.desiredSkills.map((s) => s.name.toLowerCase()));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Skill Marketplace</h1>
        <p className="text-sm text-slate-500">Browse what fellow students can teach. Every swap is time-for-time — no payments.</p>
      </div>

      <div className="card grid gap-3 sm:grid-cols-4">
        <input className="input sm:col-span-2" placeholder="Search skills or students…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level">
          <option value="">Any level</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>

      <ErrorBox error={error} />
      {toast && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{toast}</p>}
      <p className="text-sm text-slate-500">{skills.length} skill{skills.length === 1 ? '' : 's'} found</p>

      {skills.length === 0 ? <Empty>No skills match your filters.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <article key={skill.name} className={`card flex flex-col gap-3 ${wanted.has(skill.name.toLowerCase()) ? 'ring-2 ring-indigo-400' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{skill.name}</h2>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_STYLES[skill.category]}`}>{skill.category}</span>
              </div>
              {wanted.has(skill.name.toLowerCase()) && <p className="text-xs font-medium text-indigo-600">★ On your wishlist</p>}
              <ul className="space-y-2">
                {skill.offerers.map(({ student, level: lvl }) => (
                  <li key={student.id} className="flex items-center gap-2">
                    <Avatar student={student} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{student.name}{student.id === user.id && ' (you)'}</div>
                      <div className="truncate text-xs text-slate-500">{lvl} · {student.university}</div>
                    </div>
                    {student.id !== user.id && (
                      <button className="btn-secondary px-2 py-1 text-xs" onClick={() => setModal({ target: student, learn: skill.name })}>
                        Request swap
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {modal && (
        <ExchangeModal target={modal.target} initialLearn={modal.learn} onClose={() => setModal(null)}
          onSent={(ex) => setToast(`Request sent to ${ex.to.name}: you teach ${ex.offeredSkill}, you learn ${ex.requestedSkill}.`)} />
      )}
    </div>
  );
}
