export type AdSlotKey =
  | 'desktop_rail_left'
  | 'desktop_rail_right'
  | 'mobile_top_banner'
  | 'editorial_in_article'
  | 'board_in_feed'
  | 'result_below_cta';

export interface AdSlotConfig {
  key: AdSlotKey;
  slotId: string;
  format: 'auto' | 'fluid' | 'rectangle' | 'vertical' | 'horizontal';
  minHeightPx: number;
  mobileFixedSize?: { width: number; height: number };
  enabledByDefault: boolean;
  safeMarginTopPx: number;
  lazyLoad: boolean;
}

export const ADSENSE_CLIENT_ID =
  import.meta.env.VITE_ADSENSE_CLIENT_ID || 'ca-pub-9049827255129304';

/**
 * 'review': 애드센스 심사 중 (수동 슬롯 미렌더링, 심사 스크립트만 유지)
 * 'monetize': 승인 완료 후 슬롯 활성화
 */
export const ADSENSE_MODE: 'review' | 'monetize' =
  import.meta.env.VITE_ADSENSE_MODE === 'monetize' ? 'monetize' : 'review';

/**
 * 무료 체험 결제 이벤트 기간에는 연간 구독 시에도 광고를 유지합니다.
 * 정식 결제 오픈 시 VITE_FREE_BILLING_TRIAL=false 로 전환하면 연간 구독자 광고 제거가 활성화됩니다.
 */
export const IS_FREE_BILLING_TRIAL =
  import.meta.env.VITE_FREE_BILLING_TRIAL !== 'false';

export function shouldHideAdsForSubscriber(
  isYearlySubscribed: boolean,
): boolean {
  if (IS_FREE_BILLING_TRIAL) return false;
  return isYearlySubscribed;
}

/** 도구/인터랙션 화면에서는 모바일 앵커/과밀 광고 제외 */
export const ANCHOR_EXCLUDED_ROUTES = [
  '/generate',
  '/analyze',
  '/minigame',
  '/draw',
  '/login',
  '/signup',
];

const disabledSlots = new Set(
  (import.meta.env.VITE_DISABLED_AD_SLOTS || '')
    .split(',')
    .map((s: string) => s.trim())
    .filter(Boolean),
);

export const AD_SLOTS: Record<AdSlotKey, AdSlotConfig> = {
  desktop_rail_left: {
    key: 'desktop_rail_left',
    slotId: import.meta.env.VITE_AD_SLOT_DESKTOP_LEFT || '',
    format: 'vertical',
    minHeightPx: 600,
    enabledByDefault: true,
    safeMarginTopPx: 0,
    lazyLoad: false,
  },
  desktop_rail_right: {
    key: 'desktop_rail_right',
    slotId: import.meta.env.VITE_AD_SLOT_DESKTOP_RIGHT || '',
    format: 'vertical',
    minHeightPx: 600,
    enabledByDefault: true,
    safeMarginTopPx: 0,
    lazyLoad: false,
  },
  mobile_top_banner: {
    key: 'mobile_top_banner',
    slotId: import.meta.env.VITE_AD_SLOT_MOBILE_TOP || '',
    format: 'horizontal',
    minHeightPx: 100,
    mobileFixedSize: { width: 320, height: 100 },
    enabledByDefault: true,
    safeMarginTopPx: 12,
    lazyLoad: false,
  },
  editorial_in_article: {
    key: 'editorial_in_article',
    slotId: import.meta.env.VITE_AD_SLOT_EDITORIAL_IN_ARTICLE || '',
    format: 'fluid',
    minHeightPx: 250,
    enabledByDefault: true,
    safeMarginTopPx: 28,
    lazyLoad: true,
  },
  board_in_feed: {
    key: 'board_in_feed',
    slotId: import.meta.env.VITE_AD_SLOT_BOARD_IN_FEED || '',
    format: 'fluid',
    minHeightPx: 120,
    enabledByDefault: true,
    safeMarginTopPx: 16,
    lazyLoad: true,
  },
  result_below_cta: {
    key: 'result_below_cta',
    slotId: import.meta.env.VITE_AD_SLOT_RESULT_BELOW || '',
    format: 'horizontal',
    minHeightPx: 100,
    mobileFixedSize: { width: 320, height: 100 },
    enabledByDefault: import.meta.env.VITE_ENABLE_RESULT_BELOW_AD === 'true',
    safeMarginTopPx: 32,
    lazyLoad: true,
  },
};

export type AdSlotFlags = Record<AdSlotKey, boolean>;

export const DEFAULT_AD_SLOT_FLAGS: AdSlotFlags = {
  desktop_rail_left: true,
  desktop_rail_right: true,
  mobile_top_banner: true,
  editorial_in_article: true,
  board_in_feed: true,
  result_below_cta: true,
};

export const AD_SLOT_META: Record<
  AdSlotKey,
  { label: string; placement: string }
> = {
  desktop_rail_left: {
    label: '데스크톱 좌측 사이드 레일',
    placement: 'XL 이상 데스크톱 화면 좌측 세로 배너',
  },
  desktop_rail_right: {
    label: '데스크톱 우측 사이드 레일',
    placement: 'XL 이상 데스크톱 화면 우측 세로 배너',
  },
  mobile_top_banner: {
    label: '모바일·태블릿 상단 배너',
    placement: '모바일/태블릿 뷰포트 상단 (320x100 고정)',
  },
  editorial_in_article: {
    label: '장문 콘텐츠 인아티클',
    placement: '알고리즘 백서·가이드·소개·FAQ 본문 중간',
  },
  board_in_feed: {
    label: '커뮤니티 게시판 인피드',
    placement: '게시판 목록 8개 게시글마다 삽입',
  },
  result_below_cta: {
    label: '번호 생성 결과 하단',
    placement: '예측번호 생성 페이지 하단 (CTA 32px 이격)',
  },
};

export function isSlotActive(
  key: AdSlotKey,
  isYearlySubscribed: boolean,
  remoteFlags?: Partial<AdSlotFlags>,
): boolean {
  if (shouldHideAdsForSubscriber(isYearlySubscribed)) return false;
  if (remoteFlags && remoteFlags[key] === false) return false;
  if (ADSENSE_MODE !== 'monetize') return false;
  if (disabledSlots.has(key)) return false;
  const cfg = AD_SLOTS[key];
  return Boolean(cfg.enabledByDefault && cfg.slotId);
}
