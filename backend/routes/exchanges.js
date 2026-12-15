import { Router } from 'express';
import { db } from '../db/store.js';
import { newId } from '../utils/id.js';
import { STATUSES } from '../utils/constants.js';
import { normSkill, validateExchange, ValidationError } from '../utils/validate.js';
import { generatePlan } from '../utils/aiPlan.js';
import { findStudent } from './students.js';

const router = Router();

const summary = (s) => s && { id: s.id, name: s.name, university: s.university, avatarColor: s.avatarColor };

function withPeople(ex) {
  return {
    ...ex,
    from: summary(db.students.find((s) => s.id === ex.fromId)),
    to: summary(db.students.find((s) => s.id === ex.toId)),
  };
}

const newestFirst = (a, b) => b.updatedAt.localeCompare(a.updatedAt);

// GET /api/exchanges?userId=stu_1 — all exchanges involving the user
router.get('/', (req, res) => {
  const { userId } = req.query;
  const list = userId ? db.exchanges.filter((e) => e.fromId === userId || e.toId === userId) : db.exchanges;
  res.json([...list].sort(newestFirst).map(withPeople));
});

// GET /api/exchanges/dashboard/:userId — counts + grouped lists
router.get('/dashboard/:userId', (req, res) => {
  const { id } = findStudent(req.params.userId);
  const mine = db.exchanges.filter((e) => e.fromId === id || e.toId === id).sort(newestFirst).map(withPeople);
  const groups = {
    incoming: mine.filter((e) => e.status === 'pending' && e.toId === id),
    outgoing: mine.filter((e) => e.status === 'pending' && e.fromId === id),
    accepted: mine.filter((e) => e.status === 'accepted'),
    completed: mine.filter((e) => e.status === 'completed'),
    rejected: mine.filter((e) => e.status === 'rejected'),
  };
  const counts = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length]));
  res.json({ counts, ...groups });
});

router.post('/', (req, res) => {
  const data = validateExchange(req.body);
  const from = findStudent(data.fromId);
  const to = findStudent(data.toId);

  const offered = from.offeredSkills.find((s) => normSkill(s.name) === normSkill(data.offeredSkill));
  const requested = to.offeredSkills.find((s) => normSkill(s.name) === normSkill(data.requestedSkill));
  const errors = [];
  if (!offered) errors.push(`${from.name} does not offer "${data.offeredSkill}"`);
  if (!requested) errors.push(`${to.name} does not offer "${data.requestedSkill}"`);
  if (errors.length) throw new ValidationError(errors);

  const duplicate = db.exchanges.some((e) =>
    ['pending', 'accepted'].includes(e.status) &&
    [e.fromId, e.toId].sort().join() === [from.id, to.id].sort().join() &&
    [normSkill(e.offeredSkill), normSkill(e.requestedSkill)].sort().join() ===
      [normSkill(offered.name), normSkill(requested.name)].sort().join());
  if (duplicate) throw new ValidationError(['an open exchange for these skills already exists between you two']);

  const now = new Date().toISOString();
  const exchange = {
    id: newId('ex'),
    fromId: from.id,
    toId: to.id,
    offeredSkill: offered.name,
    requestedSkill: requested.name,
    message: data.message,
    status: 'pending',
    aiPlan: null,
    createdAt: now,
    updatedAt: now,
  };
  db.exchanges.push(exchange);
  db.save();
  res.status(201).json(withPeople(exchange));
});

// Allowed transitions and who may perform them.
const TRANSITIONS = {
  accepted: { from: 'pending', who: (e, actor) => actor === e.toId },
  rejected: { from: 'pending', who: (e, actor) => actor === e.toId },
  completed: { from: 'accepted', who: (e, actor) => actor === e.toId || actor === e.fromId },
};

// PATCH /api/exchanges/:id/status  { status, actorId }
router.patch('/:id/status', async (req, res) => {
  const ex = db.exchanges.find((e) => e.id === req.params.id);
  if (!ex) return res.status(404).json({ error: 'Exchange not found' });

  const { status, actorId } = req.body ?? {};
  const rule = TRANSITIONS[status];
  if (!STATUSES.includes(status) || !rule) throw new ValidationError(['status must be accepted, rejected or completed']);
  if (ex.status !== rule.from) throw new ValidationError([`cannot mark a ${ex.status} exchange as ${status}`]);
  if (!rule.who(ex, actorId)) return res.status(403).json({ error: `You are not allowed to mark this exchange ${status}` });

  if (status === 'accepted') {
    const plan = await generatePlan(findStudent(ex.fromId), findStudent(ex.toId), ex.offeredSkill, ex.requestedSkill);
    // Another request may have changed the status while the plan was generating.
    if (ex.status !== rule.from) throw new ValidationError([`exchange is already ${ex.status}`]);
    ex.aiPlan = plan;
  }
  ex.status = status;
  ex.updatedAt = new Date().toISOString();
  db.save();
  res.json(withPeople(ex));
});

export default router;
