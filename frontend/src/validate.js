// Client-side mirrors of the backend rules (backend stays the source of truth).
import { CATEGORIES, LEVELS } from './constants';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export function validateSignup({ name, email }) {
  const errors = {};
  if (name.trim().length < 2 || name.trim().length > 60) errors.name = 'Name must be 2-60 characters';
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';
  return errors;
}

export function validateProfile(p) {
  const errors = validateSignup(p);
  if (p.university.length > 80) errors.university = 'Max 80 characters';
  if (p.department.length > 80) errors.department = 'Max 80 characters';
  if (p.bio.length > 300) errors.bio = 'Max 300 characters';
  return errors;
}

/** Returns an error string or null for a new skill being added to `existing`. */
export function validateSkill(skill, existing, withLevel) {
  const name = skill.name.trim();
  if (name.length < 2 || name.length > 50) return 'Skill name must be 2-50 characters';
  if (!CATEGORIES.includes(skill.category)) return 'Pick a category';
  if (withLevel && !LEVELS.includes(skill.level)) return 'Pick a level';
  if (existing.some((s) => norm(s.name) === norm(name))) return 'You already listed this skill';
  if (existing.length >= 20) return 'Maximum 20 skills';
  return null;
}

export function validateExchange({ offeredSkill, requestedSkill, message }) {
  const errors = {};
  if (!offeredSkill) errors.offeredSkill = 'Choose a skill you will teach';
  if (!requestedSkill) errors.requestedSkill = 'Choose a skill you want to learn';
  if (message.length > 500) errors.message = 'Message must be at most 500 characters';
  return errors;
}
