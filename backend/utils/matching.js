import { normSkill } from './validate.js';

// Scoring
//   mutual  : A offers something B wants AND B offers something A wants.
//             100 base + 10 per extra overlapping skill (rawScore), score capped at 100.
//   one-way : only one direction overlaps. 40 base (45 if the current user is the learner)
//             + 10 per extra overlap, capped at 70 so it always ranks below mutual.
const MUTUAL_BASE = 100;
const ONE_WAY_BASE = 40;
const LEARN_BONUS = 5;
const EXTRA_BONUS = 10;
const ONE_WAY_CAP = 70;

/** Skills in `offered` (full objects) whose names appear in `desired`. */
function overlap(offered, desired) {
  const wanted = new Set(desired.map((s) => normSkill(s.name)));
  return offered.filter((s) => wanted.has(normSkill(s.name)));
}

export function scorePair(me, other) {
  const youTeach = overlap(me.offeredSkills, other.desiredSkills);
  const youLearn = overlap(other.offeredSkills, me.desiredSkills);
  const total = youTeach.length + youLearn.length;
  if (total === 0) return null;

  let matchType, rawScore, score;
  if (youTeach.length && youLearn.length) {
    matchType = 'mutual';
    rawScore = MUTUAL_BASE + EXTRA_BONUS * (total - 2);
    score = Math.min(100, rawScore);
  } else {
    matchType = 'one-way';
    rawScore = ONE_WAY_BASE + (youLearn.length ? LEARN_BONUS : 0) + EXTRA_BONUS * (total - 1);
    score = Math.min(ONE_WAY_CAP, rawScore);
  }
  return { matchType, score, rawScore, youTeach, youLearn };
}

export function findMatches(me, students) {
  return students
    .filter((s) => s.id !== me.id)
    .map((s) => {
      const r = scorePair(me, s);
      return r && { student: s, ...r };
    })
    .filter(Boolean)
    .sort((a, b) => b.rawScore - a.rawScore || a.student.name.localeCompare(b.student.name));
}
