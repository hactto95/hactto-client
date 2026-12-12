import fs from 'node:fs';
import path from 'node:path';

const target = path.resolve('src/data/editorialContent.ts');
if (!fs.existsSync(target)) {
  console.error('FAIL: src/data/editorialContent.ts does not exist');
  process.exit(1);
}

const raw = fs.readFileSync(target, 'utf8');
const slugMatches = [...raw.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
if (slugMatches.length < 12) {
  console.error(
    `FAIL: expected at least 12 editorial slugs, got ${slugMatches.length}`,
  );
  process.exit(1);
}

const uniqueSlugs = new Set(slugMatches);
if (uniqueSlugs.size !== slugMatches.length) {
  console.error('FAIL: duplicate editorial slugs found');
  process.exit(1);
}

const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
if (emojiRegex.test(raw)) {
  console.error('FAIL: basic Unicode emoji detected in editorialContent.ts');
  process.exit(1);
}

if (raw.length < 18000) {
  console.error(
    `FAIL: editorialContent.ts is too short (${raw.length} chars; expected >= 18000 for rich AdSense content)`,
  );
  process.exit(1);
}

console.log(
  `PASS: ${slugMatches.length} unique editorial entries validated (${raw.length} chars, 0 emojis)`,
);
