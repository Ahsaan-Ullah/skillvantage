import { Router } from 'express';
import { db } from '../db/store.js';
import { CATEGORIES, LEVELS } from '../utils/constants.js';
import { findMatches } from '../utils/matching.js';
import { normSkill, ValidationError } from '../utils/validate.js';
import { AI_FALLBACK_MESSAGE, chatJSON } from '../utils/ai.js';
import { findStudent } from './students.js';

const router = Router();
const str = (v) => (typeof v === 'string' ? v.trim() : '');

// ---------- 1. SkillBot chat ----------

const INTENTS = ['find_teacher', 'find_learner', 'mutual_match', 'exchange_help', 'profile_help', 'general'];

const compactStudent = (s) =>
  `${s.id} | ${s.name} | ${s.university} | offers: ${s.offeredSkills.map((k) => `${k.name} (${k.level})`).join(', ') || '-'} | wants: ${s.desiredSkills.map((k) => k.name).join(', ') || '-'}`;

function chatSystemPrompt(me) {
  const others = db.students.filter((s) => s.id !== me.id);
  const matches = findMatches(me, db.students).slice(0, 6)
    .map((m) => `${m.student.id} ${m.matchType} ${m.score}% (you teach: ${m.youTeach.map((s) => s.name).join(', ') || '-'}; you learn: ${m.youLearn.map((s) => s.name).join(', ') || '-'})`);
  return `You are SkillBot, the assistant of Skillvantage — a NON-MONETARY skill exchange for Pakistani university students. Students trade skills time-for-time; never mention money, prices or payment.

Language: reply in the SAME language/style as the user. If they write Roman Urdu (Urdu in Latin letters, e.g. "mujhe python kon sikha sakta hai?"), reply in friendly Roman Urdu. Otherwise English. Keep replies under 90 words.
Formatting: light Markdown only — **bold** for student names and skills, short "- " bullet lists when listing. No headings, no tables, NO emojis or emoticons.

CURRENT USER: ${compactStudent(me)}
Bio: ${me.bio || '-'}

PRECOMPUTED MATCHES for the current user (best first):
${matches.join('\n') || 'none'}

ALL OTHER STUDENTS (id | name | university | offers | wants):
${others.map(compactStudent).join('\n')}

Rules:
- Only suggest students from the list above, by exact id. Never invent students or skills.
- "Who can teach me X" → students who OFFER X. "Who needs my skills" → students who WANT something the user offers. Prefer mutual matches.
- "Plan my first swap" → pick their best mutual match and give 3 short numbered steps (message them, agree a weekly slot, start with fundamentals); suggest that student.
- "Suggest a new skill" → recommend 1-2 skills from the list that many students offer or want and that fit their profile; suggest students who teach them.
- If the user lacks skills on their profile, suggest they add some on the Profile page.
- Respond ONLY with a JSON object: {"reply": string, "suggestedStudentIds": string[] (max 4), "intent": one of ${INTENTS.join('|')}}`;
}

/** Rule-based answer used when the AI is unavailable. */
function fallbackChat(me, message) {
  const text = message.toLowerCase();
  const others = db.students.filter((s) => s.id !== me.id);
  const named = others.filter((s) => s.offeredSkills.some((k) => text.includes(normSkill(k.name).split(' ')[0])));
  const ids = (named.length ? named : findMatches(me, db.students).map((m) => m.student)).slice(0, 4).map((s) => s.id);
  return { reply: AI_FALLBACK_MESSAGE, suggestedStudentIds: ids, intent: named.length ? 'find_teacher' : 'mutual_match' };
}

router.post('/chat', async (req, res) => {
  const userId = str(req.body?.userId);
  const message = str(req.body?.message);
  const errors = [];
  if (!userId) errors.push('userId is required');
  if (message.length < 1 || message.length > 500) errors.push('message must be 1-500 characters');
  if (errors.length) throw new ValidationError(errors);
  const me = findStudent(userId);

  // Optional short history for follow-up questions: [{role: 'user'|'assistant', content}]
  const history = (Array.isArray(req.body.history) ? req.body.history : [])
    .filter((m) => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string')
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 500) }));

  let result;
  let ai = true;
  try {
    result = await chatJSON([{ role: 'system', content: chatSystemPrompt(me) }, ...history, { role: 'user', content: message }]);
  } catch (err) {
    console.warn('SkillBot fallback:', err.message);
    result = fallbackChat(me, message);
    ai = false;
  }

  const validIds = new Set(db.students.filter((s) => s.id !== me.id).map((s) => s.id));
  const ids = [...new Set(Array.isArray(result.suggestedStudentIds) ? result.suggestedStudentIds : [])]
    .filter((id) => validIds.has(id)).slice(0, 4);
  res.json({
    reply: str(result.reply) || AI_FALLBACK_MESSAGE,
    intent: INTENTS.includes(result.intent) ? result.intent : 'general',
    suggestedStudentIds: ids,
    suggestedStudents: ids.map((id) => db.students.find((s) => s.id === id)),
    ai,
  });
});

// ---------- 2. AI Swap Plan ----------

function templatePlan(ex, from, to) {
  const topics = ['Fundamentals & tools setup', 'Core techniques', 'Hands-on practice task', 'Mini project & review'];
  return {
    weeks: topics.map((topic, i) => ({
      week: i + 1,
      goal: topic,
      sessions: [
        { teacher: from.name, learner: to.name, skill: ex.offeredSkill, topic: `${ex.offeredSkill}: ${topic.toLowerCase()}`, minutes: 60 },
        { teacher: to.name, learner: from.name, skill: ex.requestedSkill, topic: `${ex.requestedSkill}: ${topic.toLowerCase()}`, minutes: 60 },
      ],
    })),
    tips: ['Agree on a fixed weekly slot.', 'Share practice files after each session.'],
  };
}

function sanitizePlan(raw, ex, from, to) {
  const weeks = Array.isArray(raw?.weeks) ? raw.weeks.slice(0, 4) : [];
  if (weeks.length !== 4) throw new Error('plan must have 4 weeks');
  return {
    weeks: weeks.map((w, i) => {
      const sessions = (Array.isArray(w.sessions) ? w.sessions : []).slice(0, 4).map((s) => ({
        teacher: str(s.teacher).slice(0, 60),
        learner: str(s.learner).slice(0, 60),
        skill: str(s.skill).slice(0, 60),
        topic: str(s.topic).slice(0, 200),
        minutes: Math.min(180, Math.max(15, Number(s.minutes) || 60)),
      })).filter((s) => s.topic);
      const teachers = new Set(sessions.map((s) => s.teacher));
      if (!teachers.has(from.name) || !teachers.has(to.name)) throw new Error(`week ${i + 1} is missing a direction`);
      return { week: i + 1, goal: str(w.goal).slice(0, 120), sessions };
    }),
    tips: (Array.isArray(raw.tips) ? raw.tips : []).map(str).filter(Boolean).slice(0, 4),
  };
}

// POST /api/ai/plan/:exchangeId  { actorId }  — generate or regenerate
router.post('/plan/:exchangeId', async (req, res) => {
  const ex = db.exchanges.find((e) => e.id === req.params.exchangeId);
  if (!ex) return res.status(404).json({ error: 'Exchange not found' });
  const actorId = str(req.body?.actorId);
  if (actorId !== ex.fromId && actorId !== ex.toId) return res.status(403).json({ error: 'Only the two students in this exchange can generate its plan' });
  if (!['accepted', 'completed'].includes(ex.status)) throw new ValidationError(['a plan can only be generated for an accepted exchange']);

  const from = findStudent(ex.fromId);
  const to = findStudent(ex.toId);
  const levelOf = (s, skill) => s.offeredSkills.find((k) => normSkill(k.name) === normSkill(skill))?.level || 'unknown';

  let plan;
  let fallbackReason = null;
  try {
    const raw = await chatJSON([
      { role: 'system', content: 'You design practical peer-learning plans for university students doing a non-monetary skill swap. Respond ONLY with JSON. No emojis.' },
      { role: 'user', content: `Create a 4-week skill swap plan.
- ${from.name} (${from.department}, ${from.university}) teaches "${ex.offeredSkill}" (their level: ${levelOf(from, ex.offeredSkill)}) to ${to.name}.
- ${to.name} (${to.department}, ${to.university}) teaches "${ex.requestedSkill}" (their level: ${levelOf(to, ex.requestedSkill)}) to ${from.name}.
Every week must have one session in EACH direction, progressing from basics to a small final project.
JSON shape: {"weeks":[{"week":1,"goal":string,"sessions":[{"teacher":"${from.name}","learner":"${to.name}","skill":"${ex.offeredSkill}","topic":string,"minutes":number},{"teacher":"${to.name}","learner":"${from.name}","skill":"${ex.requestedSkill}","topic":string,"minutes":number}]}, ...4 weeks], "tips":[string, string]}
Use the teacher names exactly as written. Topics: concrete, under 20 words.` },
    ], { maxTokens: 1500, timeoutMs: 30000 });
    plan = { ...sanitizePlan(raw, ex, from, to), source: 'ai' };
  } catch (err) {
    console.warn('Plan fallback:', err.message);
    plan = { ...templatePlan(ex, from, to), source: 'template' };
    fallbackReason = 'AI is unavailable right now, so a standard plan was created. Try "Regenerate" later.';
  }

  ex.aiPlan = { ...plan, generatedAt: new Date().toISOString() };
  ex.updatedAt = ex.aiPlan.generatedAt;
  db.save();
  res.json({ exchange: ex, fallback: fallbackReason });
});

// ---------- 3. AI profile helper ----------

function cleanSuggestions(list, withLevel, existing) {
  const seen = new Set(existing.map((s) => normSkill(s.name)));
  const out = [];
  for (const s of Array.isArray(list) ? list : []) {
    const name = str(s?.name).slice(0, 50);
    if (name.length < 2 || !CATEGORIES.includes(s?.category) || seen.has(normSkill(name))) continue;
    seen.add(normSkill(name));
    out.push(withLevel
      ? { name, category: s.category, level: LEVELS.includes(s.level) ? s.level : 'Intermediate' }
      : { name, category: s.category });
  }
  return out.slice(0, 6);
}

// POST /api/ai/suggest-skills  { userId, about }
router.post('/suggest-skills', async (req, res) => {
  const about = str(req.body?.about);
  if (about.length < 10 || about.length > 1000) throw new ValidationError(['tell us about yourself in 10-1000 characters']);
  const me = req.body?.userId ? findStudent(str(req.body.userId)) : { offeredSkills: [], desiredSkills: [] };

  // Reuse names already on the platform so suggestions line up with the matching engine.
  const vocabulary = [...new Set(db.students.flatMap((s) => [...s.offeredSkills, ...s.desiredSkills].map((k) => k.name)))];
  try {
    const raw = await chatJSON([
      { role: 'system', content: 'You help university students build a skill-exchange profile. Input may be English or Roman Urdu. Respond ONLY with JSON.' },
      { role: 'user', content: `About me: """${about}"""

Extract skills I can TEACH (with honest level) and skills I want to LEARN.
Categories (exact): ${CATEGORIES.join(', ')}. Levels (exact): ${LEVELS.join(', ')}.
Prefer these existing skill names when they fit: ${vocabulary.join(', ')}.
Skip anything I already listed: teach=[${me.offeredSkills.map((s) => s.name).join(', ')}], learn=[${me.desiredSkills.map((s) => s.name).join(', ')}].
JSON: {"offeredSkills":[{"name":string,"category":string,"level":string}],"desiredSkills":[{"name":string,"category":string}]} — max 5 each.` },
    ], { maxTokens: 600 });
    res.json({
      offeredSkills: cleanSuggestions(raw.offeredSkills, true, me.offeredSkills),
      desiredSkills: cleanSuggestions(raw.desiredSkills, false, me.desiredSkills),
      ai: true,
    });
  } catch (err) {
    console.warn('Skill suggestion fallback:', err.message, err.raw ?? '');
    res.json({ offeredSkills: [], desiredSkills: [], ai: false,
      fallback: 'AI suggestions are unavailable right now — please add your skills manually below.' });
  }
});

// ---------- 4. AI request message ----------

// POST /api/ai/message  { fromId, toId, offeredSkill, requestedSkill }  → { message, ai }
router.post('/message', async (req, res) => {
  const from = findStudent(str(req.body?.fromId));
  const to = findStudent(str(req.body?.toId));
  if (from.id === to.id) throw new ValidationError(['cannot write a message to yourself']);
  const offered = from.offeredSkills.find((s) => normSkill(s.name) === normSkill(str(req.body?.offeredSkill)));
  const requested = to.offeredSkills.find((s) => normSkill(s.name) === normSkill(str(req.body?.requestedSkill)));
  const errors = [];
  if (!offered) errors.push(`${from.name} does not offer "${str(req.body?.offeredSkill)}"`);
  if (!requested) errors.push(`${to.name} does not offer "${str(req.body?.requestedSkill)}"`);
  if (errors.length) throw new ValidationError(errors);

  const toFirst = to.name.split(' ')[0];
  const fallback = `Hi ${toFirst}! I'd love to swap skills with you: I can teach you ${offered.name} (${offered.level}) and would really like to learn ${requested.name} from you. Would a one-hour session each week work for you?`;
  try {
    const raw = await chatJSON([
      { role: 'system', content: 'You write short, warm, natural messages between Pakistani university students proposing a free skill swap. Respond ONLY with JSON. No emojis, no money.' },
      { role: 'user', content: `Write the request message from ${from.name} (${from.department || 'student'}, ${from.university || ''}) to ${toFirst} (${to.department || 'student'}, ${to.university || ''}).
${from.name.split(' ')[0]} teaches "${offered.name}" (level ${offered.level}) and wants to learn "${requested.name}".
2-3 sentences, under 60 words, friendly, propose a weekly session. A light "Salam" greeting is fine. Do not sign off with a name.
JSON: {"message": string}` },
    ], { maxTokens: 300 });
    const message = str(raw.message).slice(0, 500);
    if (!message) throw new Error('empty message');
    res.json({ message, ai: true });
  } catch (err) {
    console.warn('Message fallback:', err.message);
    res.json({ message: fallback, ai: false });
  }
});

export default router;
