export const DEFAULT_OG_IMAGE = 'https://hactto.com/og-image.png';

export const MENU_OG_IMAGE_MAP: Record<string, string> = {
  '/home': 'https://hactto.com/og/og-home.jpg',
  '/ledger': 'https://hactto.com/og/og-ledger.jpg',
  '/backtest': 'https://hactto.com/og/og-backtest.jpg',
  '/algorithms': 'https://hactto.com/og/og-algorithms.jpg',
  '/guide': 'https://hactto.com/og/og-guide.jpg',
  '/about': 'https://hactto.com/og/og-about.jpg',
  '/faq': 'https://hactto.com/og/og-faq.jpg',
  '/search': 'https://hactto.com/og/og-search.jpg',
  '/locations': 'https://hactto.com/og/og-locations.jpg',
  '/ball-analysis': 'https://hactto.com/og/og-ball-analysis.jpg',
  '/stats': 'https://hactto.com/og/og-stats.jpg',
  '/analysis-charts': 'https://hactto.com/og/og-analysis-charts.jpg',
  '/anomaly-detection': 'https://hactto.com/og/og-anomaly-detection.jpg',
  '/weather-patterns': 'https://hactto.com/og/og-weather-patterns.jpg',
  '/generate': 'https://hactto.com/og/og-generate.jpg',
  '/analyze': 'https://hactto.com/og/og-analyze.jpg',
  '/draw': 'https://hactto.com/og/og-draw.jpg',
  '/minigame': 'https://hactto.com/og/og-minigame.jpg',
  '/history': 'https://hactto.com/og/og-history.jpg',
  '/lounge': 'https://hactto.com/og/og-lounge.jpg',
  '/board': 'https://hactto.com/og/og-board.jpg',
  '/support': 'https://hactto.com/og/og-support.jpg',
};

export interface MenuOgPrerenderPage {
  routePath: string;
  canonical: string;
  title: string;
  description: string;
  image: string;
}

/**
 * Menu routes not already covered by TOOL_SEO_PAGES, prerendered so social crawlers
 * (KakaoTalk, Discord, Slack, Naver, Twitter) receive menu-specific OG metadata & images.
 */
export const MENU_OG_PRERENDER_PAGES: MenuOgPrerenderPage[] = [
  {
    routePath: '/home',
    canonical: 'https://hactto.com/',
    title: '최근 당첨번호',
    description:
      '최신 회차 로또 6/45 당첨번호, 당첨금 현황 및 AI 요약 브리핑을 실시간으로 확인하세요.',
    image: MENU_OG_IMAGE_MAP['/home'],
  },
  {
    routePath: '/search',
    canonical: 'https://hactto.com/search',
    title: '당첨번호 조회',
    description:
      '역대 로또 6/45 회차별 당첨번호, 보너스 번호 및 상관관계 분석을 빠르게 조회하세요.',
    image: MENU_OG_IMAGE_MAP['/search'],
  },
  {
    routePath: '/analysis-charts',
    canonical: 'https://hactto.com/analysis-charts',
    title: '당첨통계 차트',
    description:
      '역대 로또 번호 출현 빈도, 구간 분포, 홀짝·고저 비율, AC값 및 총합 통계를 차트로 시각화합니다.',
    image: MENU_OG_IMAGE_MAP['/analysis-charts'],
  },
  {
    routePath: '/weather-patterns',
    canonical: 'https://hactto.com/weather-patterns',
    title: '날씨·계절 패턴 분석',
    description:
      '추첨일 기상청 날씨·기온·계절 조건별 로또 당첨번호 출현 패턴과 유사 회차를 분석합니다.',
    image: MENU_OG_IMAGE_MAP['/weather-patterns'],
  },
  {
    routePath: '/analyze',
    canonical: 'https://hactto.com/analyze',
    title: '예측번호 분석',
    description:
      '내 로또 번호 조합의 역대 당첨 이력, AC값·총합·끝수합·용지 기하학 퀀트 점수를 정밀 진단하세요.',
    image: MENU_OG_IMAGE_MAP['/analyze'],
  },
  {
    routePath: '/draw',
    canonical: 'https://hactto.com/draw',
    title: '예측번호 추첨기',
    description:
      '실제 물리 엔진 기반 3D 로또 추첨기 시뮬레이터로 나만의 행운 번호를 생생하게 추첨해 보세요.',
    image: MENU_OG_IMAGE_MAP['/draw'],
  },
  {
    routePath: '/history',
    canonical: 'https://hactto.com/history',
    title: '내 당첨이력 보관함',
    description:
      '생성·저장한 로또 번호 조합과 회차별 자동 당첨 확인 결과를 한곳에서 관리하세요.',
    image: MENU_OG_IMAGE_MAP['/history'],
  },
  {
    routePath: '/board',
    canonical: 'https://hactto.com/board',
    title: '커뮤니티 게시판',
    description:
      '로또 당첨 후기, 번호 분석 노하우, AI 주간 리포트와 자유 토론을 나누는 Hactto 커뮤니티 게시판입니다.',
    image: MENU_OG_IMAGE_MAP['/board'],
  },
  {
    routePath: '/minigame',
    canonical: 'https://hactto.com/minigame',
    title: '일일 로또 미니게임',
    description:
      '스피드 로또 캐처와 데일리 로또 퀴즈에 참여하고 오늘의 행운 번호를 받아보세요.',
    image: MENU_OG_IMAGE_MAP['/minigame'],
  },
  {
    routePath: '/support',
    canonical: 'https://hactto.com/support',
    title: '1:1 문의',
    description:
      'Hactto 서비스 이용 문의, 기능 제안, 제재 소명 및 결제 지원을 1:1로 빠르게 안내받으세요.',
    image: MENU_OG_IMAGE_MAP['/support'],
  },
];

function extractPathname(canonicalOrPath?: string): string {
  if (!canonicalOrPath) return '';
  try {
    const pathname = canonicalOrPath.startsWith('http')
      ? new URL(canonicalOrPath).pathname
      : canonicalOrPath;
    return pathname.replace(/\/+$/, '') || '/';
  } catch {
    return '';
  }
}

export function resolveOgImage(
  canonicalOrPath?: string,
  explicitImage?: string,
): string {
  if (explicitImage) return explicitImage;

  const pathname = extractPathname(canonicalOrPath);
  if (pathname && MENU_OG_IMAGE_MAP[pathname]) {
    return MENU_OG_IMAGE_MAP[pathname];
  }

  for (const [prefix, url] of Object.entries(MENU_OG_IMAGE_MAP)) {
    if (pathname.startsWith(`${prefix}/`)) {
      return url;
    }
  }

  return DEFAULT_OG_IMAGE;
}
