import type { AchievementTier } from '../../services/workspaceApi';

export const BADGE_META_MAP: Record<string, { title: string }> = {
  PORTFOLIO_COLLECTOR: { title: '주간 조합 컬렉터' },
  WEEKLY_ROUTINE: { title: '주간 루틴 마스터' },
  BALANCED_DESIGNER: { title: '황금 밸런스 설계자' },
  PURCHASE_PLANNER: { title: '실전 구매 플래너' },
  BACKTEST_BIG_WIN: { title: '타임머신 잭팟 헌터' },
  BACKTEST_HIGH_RANK: { title: '역대 상위 등수 발굴가' },
  REAL_WIN_RECAP: { title: '실전 당첨 복기왕' },
  NEAR_MISS_COLLECTOR: { title: '아차상 컬렉터' },
  MINIGAME_DAILY_ONE: { title: '일일 미니게임 도전자' },
  MINIGAME_ALL_CLEAR: { title: '데일리 4종 그랜드슬램' },
};

export const GRAND_SLAM_BADGE_KEY = 'MINIGAME_ALL_CLEAR';

export const TIER_ORDER: AchievementTier[] = [
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
];

export const TIER_STYLES: Record<
  AchievementTier,
  {
    ring: string;
    bg: string;
    text: string;
    label: string;
    shortLabel: string;
    cardClass: string;
    badgeClass: string;
    circleClass: string;
    progressClass: string;
  }
> = {
  BRONZE: {
    ring: 'border-amber-600/45',
    bg: 'bg-amber-600/12',
    text: 'text-amber-700 dark:text-amber-400',
    label: 'Bronze',
    shortLabel: 'B',
    cardClass: 'border-amber-600/45',
    badgeClass:
      'border-amber-600/45 bg-amber-600/12 text-amber-700 dark:text-amber-400',
    circleClass:
      'border-amber-600/45 bg-amber-600/12 text-amber-700 dark:text-amber-400',
    progressClass: 'bg-linear-to-r from-amber-500 to-amber-600',
  },
  SILVER: {
    ring: 'border-slate-400/55',
    bg: 'bg-slate-400/15',
    text: 'text-slate-700 dark:text-slate-300',
    label: 'Silver',
    shortLabel: 'S',
    cardClass: 'border-slate-400/55',
    badgeClass:
      'border-slate-400/55 bg-slate-400/15 text-slate-700 dark:text-slate-300',
    circleClass:
      'border-slate-400/55 bg-slate-400/15 text-slate-700 dark:text-slate-300',
    progressClass: 'bg-linear-to-r from-slate-300 to-slate-400',
  },
  GOLD: {
    ring: 'border-yellow-500/55',
    bg: 'bg-yellow-500/15',
    text: 'text-yellow-700 dark:text-yellow-300',
    label: 'Gold',
    shortLabel: 'G',
    cardClass: 'border-yellow-500/55',
    badgeClass:
      'border-yellow-500/55 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300',
    circleClass:
      'border-yellow-500/55 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300',
    progressClass: 'bg-linear-to-r from-amber-400 to-yellow-300',
  },
  PLATINUM: {
    ring: 'border-slate-300/70 dark:border-slate-200/55',
    bg: 'ultra-premium-badge-circle',
    text: 'bg-linear-to-r from-sky-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent',
    label: 'Platinum',
    shortLabel: 'P',
    cardClass: 'ultra-premium-card',
    badgeClass: 'ultra-premium-badge',
    circleClass: 'ultra-premium-badge-circle',
    progressClass: 'ultra-premium-progress',
  },
};

export function parseEquippedBadge(raw: string | null | undefined): {
  key: string;
  title: string;
  tier: AchievementTier;
} | null {
  if (!raw) return null;
  const [key, maybeTier] = raw.split(':');
  const meta = BADGE_META_MAP[key];
  if (!meta) return null;
  const tier: AchievementTier =
    maybeTier === 'BRONZE' ||
    maybeTier === 'SILVER' ||
    maybeTier === 'GOLD' ||
    maybeTier === 'PLATINUM'
      ? maybeTier
      : 'BRONZE';
  return { key, title: meta.title, tier };
}
