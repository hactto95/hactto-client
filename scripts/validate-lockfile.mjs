import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const lockfilePath = path.resolve(process.cwd(), 'package-lock.json');

if (!fs.existsSync(lockfilePath)) {
  console.error('❌ package-lock.json not found.');
  process.exit(1);
}

const lock = JSON.parse(fs.readFileSync(lockfilePath, 'utf8'));
const packages = lock.packages || {};
const invalidEntries = [];

for (const [key, meta] of Object.entries(packages)) {
  if (key === '' || meta?.link === true) continue;
  if (
    !meta ||
    typeof meta.version !== 'string' ||
    !/^\d+\.\d+\.\d+/.test(meta.version)
  ) {
    invalidEntries.push({
      key,
      version: meta?.version ?? null,
    });
  }
}

if (invalidEntries.length > 0) {
  console.error(
    `❌ Found ${invalidEntries.length} invalid package-lock.json entries (missing/invalid version, causes "npm error Invalid Version" in CI):`,
  );
  for (const entry of invalidEntries) {
    console.error(`   - ${entry.key} (version: ${String(entry.version)})`);
  }
  console.error(
    '💡 Fix by regenerating lockfile online: rm -f package-lock.json && npm install',
  );
  process.exit(1);
}

console.log(
  `✅ package-lock.json validated (${Object.keys(packages).length} entries, 0 invalid versions).`,
);
