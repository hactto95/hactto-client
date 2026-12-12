import fs from 'node:fs';
import path from 'node:path';

const requiredRoutes = [
  'index.html',
  'about/index.html',
  'faq/index.html',
  'algorithms/index.html',
  'algorithms/balance-sum/index.html',
  'guide/index.html',
  'guide/quant-metrics/index.html',
  'terms/index.html',
  'privacy/index.html',
  'refund/index.html',
];

for (const rel of requiredRoutes) {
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
  if (!html.includes('rel="canonical"')) {
    console.error(`FAIL: dist/${rel} missing canonical tag`);
    process.exit(1);
  }
}

console.log(`PASS: ${requiredRoutes.length} prerendered HTML files verified`);
