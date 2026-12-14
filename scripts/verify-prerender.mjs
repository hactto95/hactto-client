import fs from 'node:fs';
import path from 'node:path';
import { EDITORIAL_ARTICLES } from '../src/data/editorialContent.ts';
import { LEGAL_DOCUMENT_LIST } from '../src/data/legalDocuments.ts';
import { TOOL_SEO_PAGES } from '../src/data/toolSeoMeta.ts';

// 1. Verify clean SPA fallback shell (_spa.html) has ZERO hardcoded canonical tags
const spaPath = path.resolve('dist/_spa.html');
if (!fs.existsSync(spaPath)) {
  console.error('FAIL: missing SPA fallback file dist/_spa.html');
  process.exit(1);
}
const spaHtml = fs.readFileSync(spaPath, 'utf8');
if (spaHtml.includes('rel="canonical"')) {
  console.error(
    'FAIL: dist/_spa.html must NOT contain a hardcoded rel="canonical" tag',
  );
  process.exit(1);
}

// 2. Verify all prerendered routes have valid semantic HTML and exact single canonical
const expectedRoutes = [
  { rel: 'index.html', canonical: 'https://hactto.com/' },
  { rel: 'algorithms/index.html', canonical: 'https://hactto.com/algorithms' },
  { rel: 'guide/index.html', canonical: 'https://hactto.com/guide' },
  ...EDITORIAL_ARTICLES.map((a) => ({
    rel: `${a.routePath.replace(/^\/+/, '')}/index.html`,
    canonical: `https://hactto.com${a.routePath}`,
  })),
  ...LEGAL_DOCUMENT_LIST.map((l) => ({
    rel: `${l.routePath.replace(/^\/+/, '')}/index.html`,
    canonical: l.canonical,
  })),
  ...TOOL_SEO_PAGES.map((t) => ({
    rel: `${t.routePath.replace(/^\/+/, '')}/index.html`,
    canonical: t.canonical,
  })),
];

for (const { rel, canonical } of expectedRoutes) {
  const full = path.resolve('dist', rel);
  if (!fs.existsSync(full)) {
    console.error(`FAIL: missing prerendered file dist/${rel}`);
    process.exit(1);
  }
  const html = fs.readFileSync(full, 'utf8');
  if (html.includes('데이터를 불러오고 있어요...')) {
    console.error(`FAIL: dist/${rel} still contains loading spinner text`);
    process.exit(1);
  }
  if (!html.includes('<main') && !html.includes('<article')) {
    console.error(`FAIL: dist/${rel} lacks semantic main/article content`);
    process.exit(1);
  }
  const canonicalMatches = html.match(/rel="canonical"/g) ?? [];
  if (canonicalMatches.length !== 1) {
    console.error(
      `FAIL: dist/${rel} expected exactly 1 canonical tag, found ${canonicalMatches.length}`,
    );
    process.exit(1);
  }
  if (!html.includes(`<link rel="canonical" href="${canonical}" />`)) {
    console.error(
      `FAIL: dist/${rel} canonical mismatch (expected ${canonical})`,
    );
    process.exit(1);
  }
}

console.log(
  `PASS: dist/_spa.html (0 canonical) + ${expectedRoutes.length} prerendered HTML files verified`,
);
