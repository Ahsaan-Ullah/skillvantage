import { CATEGORIES, LEVELS } from './constants.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (v) => (typeof v === 'string' ? v.trim() : '');

export const normSkill = (name) => str(name).toLowerCase().replace(/\s+/g, ' ');

export class ValidationError extends Error {
  constructor(errors) {
    super(errors.join('; '));
    this.status = 400;
    this.errors = errors;
  }
}

function cleanSkillList(list, field, withLevel, errors) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) { errors.push(`${field} must be an array`); return []; }
  if (list.length > 20) errors.push(`${field} can have at most 20 skills`);
  const seen = new Set();
  const out = [];
  list.forEach((s, i) => {
    const name = str(s?.name);
    const category = str(s?.category);
    if (name.length < 2 || name.length > 50) errors.push(`${field}[${i}].name must be 2-50 characters`);
    if (!CATEGORIES.includes(category)) errors.push(`${field}[${i}].category must be one of ${CATEGORIES.join(', ')}`);
    const level = str(s?.level);
    if (withLevel && !LEVELS.includes(level)) errors.push(`${field}[${i}].level must be one of ${LEVELS.join(', ')}`);
    if (seen.has(normSkill(name))) errors.push(`${field} contains duplicate skill "${name}"`);
    seen.add(normSkill(name));
    out.push(withLevel ? { name, category, level } : { name, category });
  });
  return out;
}

/** Validates a student payload. `partial` allows omitting fields (for updates). */
export function validateStudent(body, { partial = false } = {}) {
  const errors = [];
  const out = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('name')) {
    out.name = str(body.name);
    if (out.name.length < 2 || out.name.length > 60) errors.push('name must be 2-60 characters');
  }
  if (!partial || has('email')) {
    out.email = str(body.email).toLowerCase();
    if (!EMAIL_RE.test(out.email)) errors.push('email must be a valid email address');
  }
  for (const [k, max] of [['university', 80], ['department', 80], ['bio', 300]]) {
    if (has(k)) {
      out[k] = str(body[k]);
      if (out[k].length > max) errors.push(`${k} must be at most ${max} characters`);
    } else if (!partial) out[k] = '';
  }
  if (!partial || has('offeredSkills')) out.offeredSkills = cleanSkillList(body.offeredSkills, 'offeredSkills', true, errors);
  if (!partial || has('desiredSkills')) out.desiredSkills = cleanSkillList(body.desiredSkills, 'desiredSkills', false, errors);

  if (errors.length) throw new ValidationError(errors);
  return out;
}

export function validateExchange(body) {
  const errors = [];
  const out = {
    fromId: str(body.fromId),
    toId: str(body.toId),
    offeredSkill: str(body.offeredSkill),
    requestedSkill: str(body.requestedSkill),
    message: str(body.message),
  };
  if (!out.fromId) errors.push('fromId is required');
  if (!out.toId) errors.push('toId is required');
  if (out.fromId && out.fromId === out.toId) errors.push('cannot send an exchange to yourself');
  if (!out.offeredSkill) errors.push('offeredSkill is required');
  if (!out.requestedSkill) errors.push('requestedSkill is required');
  if (out.message.length > 500) errors.push('message must be at most 500 characters');
  if (errors.length) throw new ValidationError(errors);
  return out;
}
