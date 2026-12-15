// Usage: npm run seed  — resets db/data.json to the seed data
import { db } from './store.js';

db.reset();
console.log(`Seeded ${db.students.length} students and ${db.exchanges.length} exchanges.`);
