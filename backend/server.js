import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import studentsRouter from './routes/students.js';
import matchesRouter from './routes/matches.js';
import exchangesRouter from './routes/exchanges.js';
import aiRouter from './routes/ai.js';
import { aiConfigured } from './utils/ai.js';
import { CATEGORIES, LEVELS } from './utils/constants.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/meta', (_req, res) => res.json({ categories: CATEGORIES, levels: LEVELS, aiEnabled: aiConfigured() }));
app.use('/api/students', studentsRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/exchanges', exchangesRouter);
app.use('/api/ai', aiRouter);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// Express 5 forwards thrown/rejected errors here.
app.use((err, _req, res, _next) => {
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: err.message || 'Server error', errors: err.errors });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Skillvantage API on http://localhost:${PORT}`));
