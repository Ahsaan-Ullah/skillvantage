import { Router } from 'express';
import { db } from '../db/store.js';
import { findMatches } from '../utils/matching.js';
import { findStudent } from './students.js';

const router = Router();

router.get('/:userId', (req, res) => {
  const me = findStudent(req.params.userId);
  res.json(findMatches(me, db.students));
});

export default router;
