import { Router } from 'express';
import { db } from '../db/store.js';
import { newId } from '../utils/id.js';
import { AVATAR_COLORS } from '../utils/constants.js';
import { validateStudent, ValidationError } from '../utils/validate.js';

const router = Router();

export function findStudent(id) {
  const s = db.students.find((x) => x.id === id);
  if (!s) {
    const err = new Error('Student not found');
    err.status = 404;
    throw err;
  }
  return s;
}

router.get('/', (_req, res) => res.json(db.students));

router.get('/:id', (req, res) => res.json(findStudent(req.params.id)));

router.post('/', (req, res) => {
  const data = validateStudent(req.body);
  if (db.students.some((s) => s.email === data.email)) {
    throw new ValidationError(['a student with this email already exists']);
  }
  const student = {
    id: newId('stu'),
    ...data,
    avatarColor: AVATAR_COLORS[db.students.length % AVATAR_COLORS.length],
  };
  db.students.push(student);
  db.save();
  res.status(201).json(student);
});

router.put('/:id', (req, res) => {
  const student = findStudent(req.params.id);
  const data = validateStudent(req.body, { partial: true });
  if (data.email && db.students.some((s) => s.email === data.email && s.id !== student.id)) {
    throw new ValidationError(['a student with this email already exists']);
  }
  Object.assign(student, data);
  db.save();
  res.json(student);
});

export default router;
