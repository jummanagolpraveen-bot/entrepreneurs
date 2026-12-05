import fs from 'node:fs';
import path from 'node:path';

const localesDir = path.resolve('src/locales');
const files = ['en.json', 'hi.json', 'kn.json'];

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

const maps = {};
for (const file of files) {
  const fullPath = path.join(localesDir, file);
  if (!fs.existsSync(fullPath)) {
    console.error(`Missing locale file: ${fullPath}`);
    process.exit(1);
  }
  maps[file] = new Set(flattenKeys(JSON.parse(fs.readFileSync(fullPath, 'utf8'))));
}

const base = maps['en.json'];
let hasError = false;

for (const file of files.slice(1)) {
  const target = maps[file];
  for (const key of base) {
    if (!target.has(key)) {
      console.error(`[${file}] Missing key: ${key}`);
      hasError = true;
    }
  }
  for (const key of target) {
    if (!base.has(key)) {
      console.error(`[${file}] Extra key not in en.json: ${key}`);
      hasError = true;
    }
  }
}

if (hasError) {
  process.exit(1);
}

console.log(`Locale parity OK (${base.size} keys across en, hi, kn).`);
