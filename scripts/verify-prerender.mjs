import fs from 'node:fs';
import path from 'node:path';
import { EDITORIAL_ARTICLES } from '../src/data/editorialContent.ts';
import { LEGAL_DOCUMENT_LIST } from '../src/data/legalDocuments.ts';
import { MENU_OG_PRERENDER_PAGES } from '../src/data/ogImages.ts';
import { TOOL_SEO_PAGES } from '../src/data/toolSeoMeta.ts';

const SITE_ORIGIN = 'https://hactto.com';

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

function assertLocalOgImageExists(rel, html) {
  const ogMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/);
  if (!ogMatch || !ogMatch[1]) {
    console.error(`FAIL: dist/${rel} is missing a valid og:image meta tag`);
    process.exit(1);
  }
  const ogUrl = ogMatch[1];

  // Conditional local OG verification: only check static file existence for local host assets
  // (keeps future external CDN or dynamic /api/og endpoints unblocked).
  if (ogUrl.startsWith(`${SITE_ORIGIN}/`) && !ogUrl.startsWith(`${SITE_ORIGIN}/api/`)) {
    const assetRelPath = ogUrl.slice(`${SITE_ORIGIN}/`.length).split('?')[0];
    const assetFullPath = path.resolve('dist', assetRelPath);
    if (!fs.existsSync(assetFullPath)) {
      console.error(
        `FAIL: dist/${rel} references missing local og:image asset dist/${assetRelPath}`,
      );
      process.exit(1);
    }
  }
}

// 2. Verify all prerendered routes have valid semantic HTML, exact single canonical, and valid OG image
const expectedRoutes = [
  { rel: 'index.html', canonical: `${SITE_ORIGIN}/` },
  { rel: 'algorithms/index.html', canonical: `${SITE_ORIGIN}/algorithms` },
  { rel: 'guide/index.html', canonical: `${SITE_ORIGIN}/guide` },
  ...EDITORIAL_ARTICLES.map((a) => ({
    rel: `${a.routePath.replace(/^\/+/, '')}/index.html`,
    canonical: `${SITE_ORIGIN}${a.routePath}`,
  })),
  ...LEGAL_DOCUMENT_LIST.map((l) => ({
    rel: `${l.routePath.replace(/^\/+/, '')}/index.html`,
    canonical: l.canonical,
  })),
  ...TOOL_SEO_PAGES.map((t) => ({
    rel: `${t.routePath.replace(/^\/+/, '')}/index.html`,
    canonical: t.canonical,
  })),
  ...MENU_OG_PRERENDER_PAGES.map((m) => ({
    rel: `${m.routePath.replace(/^\/+/, '')}/index.html`,
    canonical: m.canonical,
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
  assertLocalOgImageExists(rel, html);
}

// 3. Cross-check public/sitemap.xml: every <loc> must have prerendered HTML, matching canonical, and valid OG image
const sitemapPath = path.resolve('public/sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error('FAIL: missing public/sitemap.xml');
  process.exit(1);
}
const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
const sitemapLocs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
  m[1].trim(),
);

if (sitemapLocs.length === 0) {
  console.error('FAIL: public/sitemap.xml contains no <loc> entries');
  process.exit(1);
}

for (const loc of sitemapLocs) {
  if (!loc.startsWith(SITE_ORIGIN)) {
    console.error(`FAIL: sitemap.xml <loc> must start with ${SITE_ORIGIN}: ${loc}`);
    process.exit(1);
  }
  const pathname = new URL(loc).pathname.replace(/\/+$/, '');
  const rel = pathname ? `${pathname.replace(/^\/+/, '')}/index.html` : 'index.html';
  const full = path.resolve('dist', rel);
  if (!fs.existsSync(full)) {
    console.error(
      `FAIL: sitemap.xml URL ${loc} has no prerendered HTML at dist/${rel}`,
    );
    process.exit(1);
  }
  const html = fs.readFileSync(full, 'utf8');
  if (!html.includes(`<link rel="canonical" href="${loc}" />`)) {
    console.error(
      `FAIL: sitemap.xml URL ${loc} canonical mismatch in dist/${rel}`,
    );
    process.exit(1);
  }
  assertLocalOgImageExists(rel, html);
}

console.log(
  `PASS: dist/_spa.html (0 canonical) + ${expectedRoutes.length} prerendered HTML files + ${sitemapLocs.length} sitemap.xml URLs (canonical & OG) verified`,
);
