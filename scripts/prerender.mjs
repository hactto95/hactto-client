import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EDITORIAL_ARTICLES } from '../src/data/editorialContent.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('FAIL: dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const templateHtml = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderShell({ title, description, canonical, bodyHtml, structuredData }) {
  const fullTitle = title
    ? `${title} | Hactto - AI 기반 로또 분석`
    : 'Hactto - AI 기반 로또 분석';

  let html = templateHtml;
  html = html.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(fullTitle)}</title>`,
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
  );

  const extraHead = [
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    structuredData
      ? `<script type="application/ld+json">${JSON.stringify(structuredData)}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  html = html.replace('</head>', `    ${extraHead}\n  </head>`);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${bodyHtml}</div>`,
  );

  return html;
}

function writeRoute(routePath, html) {
  const normalized = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  const outPath = normalized
    ? path.join(distDir, normalized, 'index.html')
    : path.join(distDir, 'index.html');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
}

const navFooterLinks = `
  <nav aria-label="주요 문서" style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px;font-size:14px;">
    <a href="/about">플랫폼 소개</a>
    <a href="/algorithms">알고리즘 백서</a>
    <a href="/guide">데이터 분석 가이드</a>
    <a href="/faq">자주 묻는 질문</a>
    <a href="/generate">번호 생성기</a>
    <a href="/stats">통계 대시보드</a>
    <a href="/board">커뮤니티</a>
    <a href="/terms">이용약관</a>
    <a href="/privacy">개인정보처리방침</a>
    <a href="/refund">환불 규정</a>
  </nav>
`;

// 1. Root static brand shell (no weekly volatile numbers to avoid staleness)
const rootBody = `
  <main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Pretendard,Inter,sans-serif;line-height:1.7;">
    <header>
      <h1>Hactto - 데이터 기반 로또 6/45 통계·퀀트 분석 플랫폼</h1>
      <p>Hactto(핵또)는 14종 통계 알고리즘, 퀀트 지표(AC값·총합·끝수합·홀짝·고저·열온냉), 용지 기하학 좌표 분석, 역대 당첨 통계와 3D 추첨 시뮬레이터를 제공하는 로또 데이터 분석 플랫폼입니다.</p>
    </header>
    <section>
      <h2>핵심 분석 알고리즘 및 가이드</h2>
      <ul>
        ${EDITORIAL_ARTICLES.map(
          (a) =>
            `<li><a href="${escapeHtml(a.routePath)}"><strong>${escapeHtml(a.title)}</strong></a> - ${escapeHtml(a.subtitle)}</li>`,
        ).join('\n        ')}
      </ul>
    </section>
    <section>
      <h2>책임 있는 데이터 분석 원칙</h2>
      <p>로또 6/45 추첨은 매 회차 물리적으로 독립된 시행이며, Hactto는 당첨을 보장하지 않습니다. 모든 통계 모델과 백테스트 지표는 과거 데이터 분포를 투명하게 탐색하기 위한 참고 자료로 제공됩니다.</p>
    </section>
    <footer>
      <p>상호명: 핵또 · 대표자명: 김수완 · 사업자등록번호: 519-18-02415 · 이메일: hactto95@gmail.com</p>
      ${navFooterLinks}
    </footer>
  </main>
`;

writeRoute(
  '/',
  renderShell({
    title: '',
    description:
      '역대 당첨 패턴과 14종 통계 알고리즘, AC값·총합·기하학 퀀트 지표를 투명하게 분석하는 로또 6/45 데이터 분석 플랫폼 Hactto입니다.',
    canonical: 'https://hactto.com/',
    bodyHtml: rootBody,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Hactto',
      url: 'https://hactto.com/',
    },
  }),
);

// 2. Hub pages (/algorithms, /guide)
for (const hub of [
  {
    routePath: '/algorithms',
    category: 'algorithms',
    title: '로또 통계 알고리즘 백서',
    heading: 'Hactto 14종 로또 통계 알고리즘 백서',
    description:
      '밸런스(총합·홀짝), 빈도(페어·트리플), 가중치(열번호·냉번호·통합) 3대 계열 14종 알고리즘의 수학적 원리와 필터링 구조를 투명하게 공개합니다.',
  },
  {
    routePath: '/guide',
    category: 'guides',
    title: '로또 퀀트·확률 데이터 분석 가이드',
    heading: '로또 6/45 퀀트 지표 및 확률 분석 가이드',
    description:
      'AC값, 총합, 끝수합, 조합론적 당첨 확률, 용지 기하학 좌표, 백테스트 신뢰도 점수까지 로또 데이터 분석의 핵심 개념을 체계적으로 정리했습니다.',
  },
]) {
  const list = EDITORIAL_ARTICLES.filter((a) => a.category === hub.category);
  const bodyHtml = `
    <main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:Pretendard,Inter,sans-serif;line-height:1.7;">
      <header>
        <h1>${escapeHtml(hub.heading)}</h1>
        <p>${escapeHtml(hub.description)}</p>
      </header>
      <section>
        ${list
          .map(
            (a) => `
          <article style="margin-bottom:24px;">
            <h2><a href="${escapeHtml(a.routePath)}">${escapeHtml(a.title)}</a></h2>
            <p>${escapeHtml(a.subtitle)}</p>
          </article>`,
          )
          .join('\n')}
      </section>
      ${navFooterLinks}
    </main>
  `;
  writeRoute(
    hub.routePath,
    renderShell({
      title: hub.title,
      description: hub.description,
      canonical: `https://hactto.com${hub.routePath}`,
      bodyHtml,
    }),
  );
}

// 3. All editorial articles (/about, /faq, /algorithms/*, /guide/*)
for (const article of EDITORIAL_ARTICLES) {
  const canonical = `https://hactto.com${article.routePath}`;
  const bodyHtml = `
    <main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:Pretendard,Inter,sans-serif;line-height:1.8;">
      <article>
        <header>
          <p>${escapeHtml(article.categoryLabel)} · 최종 갱신 ${escapeHtml(article.updatedAt)}</p>
          <h1>${escapeHtml(article.title)}</h1>
          <p>${escapeHtml(article.subtitle)}</p>
        </header>
        ${article.sections
          .map(
            (sec) => `
          <section id="${escapeHtml(sec.id)}" style="margin-top:24px;">
            <h2>${escapeHtml(sec.heading)}</h2>
            ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')}
            ${sec.formulaNote ? `<pre>${escapeHtml(sec.formulaNote)}</pre>` : ''}
            ${
              sec.bullets && sec.bullets.length > 0
                ? `<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
                : ''
            }
          </section>`,
          )
          .join('\n')}
        <footer style="margin-top:32px;">
          <p>로또 6/45 추첨은 매 회차 물리적으로 독립된 시행이며, 본 문서의 통계 모델과 분석 지표는 과거 데이터 탐색을 돕기 위한 참고 자료입니다.</p>
          ${navFooterLinks}
        </footer>
      </article>
    </main>
  `;

  writeRoute(
    article.routePath,
    renderShell({
      title: article.title,
      description: article.description,
      canonical,
      bodyHtml,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.description,
        dateModified: article.updatedAt,
        mainEntityOfPage: canonical,
      },
    }),
  );
}

// 4. Standalone legal policy pages (/terms, /privacy, /refund)
const legalPages = [
  {
    routePath: '/terms',
    title: '이용약관',
    description:
      'Hactto(핵또) 서비스 이용약관, 회원의 권리와 의무, 통계 정보 면책 및 커뮤니티 운영 기준을 안내합니다.',
    body: '본 약관은 핵또(Hactto)가 운영하는 로또 6/45 데이터 분석 플랫폼의 이용 조건과 권리·의무를 규정합니다. 회사가 제공하는 모든 통계, 14종 알고리즘 및 퀀트 지표는 정보 제공 목적이며 당첨을 보장하지 않습니다. 만 19세 이상 성인만 이용할 수 있으며, 당첨인증 게시판 이미지 위조 및 도용을 금지합니다.',
  },
  {
    routePath: '/privacy',
    title: '개인정보처리방침',
    description:
      'Hactto(핵또)의 개인정보 수집 항목, 이용 목적, 보유·파기 기간, Google AdSense 쿠키 안내 및 보호책임자 정보를 공개합니다.',
    body: '핵또(Hactto)는 회원가입, 개인 번호 분석 이력 관리, 구독 결제 및 환불 응대, 어뷰징 방지를 위해 최소한의 개인정보만 수집합니다. 회원 탈퇴 시 법정 보관 기간을 제외한 데이터는 지체 없이 파기합니다. Google AdSense 맞춤형 광고 쿠키는 브라우저 또는 Google 광고 설정에서 거부할 수 있습니다. 개인정보 보호책임자: 김수완 (hactto95@gmail.com).',
  },
  {
    routePath: '/refund',
    title: '환불 규정',
    description:
      'Hactto 유료 구독 결제 취소, 7일 이내 청약철회, 중도 해지 시 일할 계산 환불 기준 및 신청 절차를 안내합니다.',
    body: '결제일로부터 7일 이내에 유료 전용 기능을 사용하지 않은 경우 전액 환불이 가능합니다. 7일 경과 또는 유료 기능 이용 후 중도 해지 시 이용 일수와 결제 수수료를 공제한 잔여 금액을 합리적 기준에 따라 환불합니다. 고객지원(/support) 또는 이메일(hactto95@gmail.com)로 접수 시 영업일 기준 3일 이내 처리합니다.',
  },
];

for (const legal of legalPages) {
  const canonical = `https://hactto.com${legal.routePath}`;
  const bodyHtml = `
    <main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:Pretendard,Inter,sans-serif;line-height:1.8;">
      <article>
        <h1>Hactto ${escapeHtml(legal.title)}</h1>
        <p>${escapeHtml(legal.description)}</p>
        <p>${escapeHtml(legal.body)}</p>
        ${navFooterLinks}
      </article>
    </main>
  `;
  writeRoute(
    legal.routePath,
    renderShell({
      title: legal.title,
      description: legal.description,
      canonical,
      bodyHtml,
    }),
  );
}

console.log(
  `PRERENDER COMPLETE: 1 root + 2 hubs + ${EDITORIAL_ARTICLES.length} articles + ${legalPages.length} legal pages generated.`,
);
