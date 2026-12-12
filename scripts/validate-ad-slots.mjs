import fs from 'node:fs';
import path from 'node:path';

const adSlotsRaw = fs.readFileSync(
  path.resolve('src/config/adSlots.ts'),
  'utf8',
);
const bannerRaw = fs.readFileSync(
  path.resolve('src/components/AdSenseBanner.tsx'),
  'utf8',
);

if (
  adSlotsRaw.includes('ca-pub-XXXXXXXXXXXXXXXX') ||
  bannerRaw.includes('ca-pub-XXXXXXXXXXXXXXXX')
) {
  console.error('FAIL: placeholder ca-pub-XXXXXXXXXXXXXXXX still present');
  process.exit(1);
}

if (bannerRaw.includes('overflow-hidden')) {
  console.error(
    'FAIL: overflow-hidden detected in AdSenseBanner.tsx (risk of Ad Cropping policy violation)',
  );
  process.exit(1);
}

for (const route of ['/generate', '/analyze', '/minigame', '/draw']) {
  if (!adSlotsRaw.includes(`'${route}'`)) {
    console.error(`FAIL: ${route} missing from ANCHOR_EXCLUDED_ROUTES`);
    process.exit(1);
  }
}

console.log('PASS: adSlots.ts and AdSenseBanner.tsx policy guardrails verified');
