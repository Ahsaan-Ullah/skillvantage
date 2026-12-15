// Pure view helpers derived from API data (no business rules — matching stays in the backend).
import { LEVELS } from '../constants';

export const norm = (s) => s.trim().toLowerCase();
export const levelScore = (level) => LEVELS.indexOf(level) + 1; // 1..4

/** One entry per (student, offered skill). */
export function offerings(students) {
  return students.flatMap((student) =>
    student.offeredSkills.map((skill) => ({ key: `${student.id}:${skill.name}`, skill, student })));
}

/** Unique offered skills with how many students teach each, most popular first. */
export function skillSummary(students) {
  const map = new Map();
  for (const { skill } of offerings(students)) {
    const k = norm(skill.name);
    if (!map.has(k)) map.set(k, { name: skill.name, category: skill.category, count: 0 });
    map.get(k).count++;
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

const overlap = (offered, wanted) => offered.filter((o) => wanted.some((w) => norm(w.name) === norm(o.name)));

/** Best mutual pair on the platform — used for the hero illustration when logged out. */
export function topMutualPair(students) {
  let best = null;
  for (let i = 0; i < students.length; i++) {
    for (let j = i + 1; j < students.length; j++) {
      const [a, b] = [students[i], students[j]];
      const aTeaches = overlap(a.offeredSkills, b.desiredSkills);
      const bTeaches = overlap(b.offeredSkills, a.desiredSkills);
      if (!aTeaches.length || !bTeaches.length) continue;
      const total = aTeaches.length + bTeaches.length;
      if (!best || total > best.total) best = { a, b, aTeaches, bTeaches, total };
    }
  }
  return best;
}

export const firstName = (s) => s?.name?.split(' ')[0] ?? '';
