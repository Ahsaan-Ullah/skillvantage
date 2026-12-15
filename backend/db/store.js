import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildSeed } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, 'data.json');

let cache = null;

function load() {
  if (cache) return cache;
  if (!fs.existsSync(DATA_FILE)) {
    cache = buildSeed();
    persist();
  } else {
    cache = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  }
  return cache;
}

function persist() {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

export const db = {
  get students() { return load().students; },
  get exchanges() { return load().exchanges; },
  save: persist,
  reset() { cache = buildSeed(); persist(); },
};
