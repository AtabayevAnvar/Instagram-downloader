import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const messagesDir = path.resolve(__dirname, '../messages');

function getKeys(obj, prefix = '') {
  let keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullPath = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      keys = keys.concat(getKeys(value, fullPath));
    } else {
      keys.push(fullPath);
    }
  }
  return keys.sort();
}

const en = JSON.parse(fs.readFileSync(path.join(messagesDir, 'en.json'), 'utf8'));
const ru = JSON.parse(fs.readFileSync(path.join(messagesDir, 'ru.json'), 'utf8'));
const uz = JSON.parse(fs.readFileSync(path.join(messagesDir, 'uz.json'), 'utf8'));

const enKeys = getKeys(en);
const ruKeys = getKeys(ru);
const uzKeys = getKeys(uz);

let hasError = false;

for (const key of enKeys) {
  if (!ruKeys.includes(key)) {
    console.error(`Missing translation key in ru.json: ${key}`);
    hasError = true;
  }
  if (!uzKeys.includes(key)) {
    console.error(`Missing translation key in uz.json: ${key}`);
    hasError = true;
  }
}

for (const key of ruKeys) {
  if (!enKeys.includes(key)) {
    console.error(`Extra key found in ru.json that is not in en.json: ${key}`);
    hasError = true;
  }
}

for (const key of uzKeys) {
  if (!enKeys.includes(key)) {
    console.error(`Extra key found in uz.json that is not in en.json: ${key}`);
    hasError = true;
  }
}

if (hasError) {
  console.error("i18n key consistency test FAILED!");
  process.exit(1);
} else {
  console.log(`i18n key check PASSED! All 3 languages match with ${enKeys.length} identical keys.`);
}
