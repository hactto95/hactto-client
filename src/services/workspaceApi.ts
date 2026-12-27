import { authFetch } from '../context/AuthContext';
import { API_BASE_URL } from '../utils';

export type AchievementCategory = 'WEEKLY' | 'EXPLORE' | 'RECAP' | 'MINIGAME';
export type AchievementTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
export type AchievementCurrentTier = 'LOCKED' | AchievementTier;

export interface AchievementDefinition {
  key: string;
  title: string;
  description: string;
  unitLabel?: string;
  category: AchievementCategory;
  tier: AchievementTier;
  target: number;
  tiers?: Record<AchievementTier, number>;
  ctaPath: string;
  ctaLabel: string;
}

export interface UserAchievementView extends AchievementDefinition {
  unitLabel: string;
  tiers: Record<AchievementTier, number>;
  progress: number;
  currentTier: AchievementCurrentTier;
  nextTier: AchievementTier | null;
  nextTarget: number;
  isMaxTier: boolean;
  unlockedAt: string | null;
  isUnlocked: boolean;
  isEquipped: boolean;
}

export interface AchievementsOverview {
  equippedBadgeKey: string | null;
  unlockedCount: number;
  totalCount: number;
  totalStagesUnlocked: number;
  totalStagesCount: number;
  items: UserAchievementView[];
}

export interface PortfolioBalanceReport {
  totalGames: number;
  uniqueCoverageCount: number;
  coveragePercent: number;
  numberFrequency: Record<number, number>;
  overheatedNumbers: number[];
  sectionDistribution: [number, number, number, number, number];
  balanceScore: number;
  balanceGrade: 'EMPTY' | 'EXCELLENT' | 'GOOD' | 'IMBALANCED';
}

export interface PortfolioItem {
  id: number;
  targetEpisode: number;
  numbers: number[];
  source: string;
  algorithmKey: string | null;
  isPurchased: boolean;
  sortOrder?: number;
  memo: string | null;
  matchedRank: number | null;
  matchedCount: number | null;
  bonusMatched: boolean | null;
  prizeAmount: number | null;
  scoredAt: string | null;
  createdAt: string;
}

export interface PortfolioResponse {
  targetEpisode: number;
  latestDrawnEpisode: number;
  isDrawPendingWindow: boolean;
  purchasedCount: number;
  balance: PortfolioBalanceReport;
  items: PortfolioItem[];
}

export interface DashboardPersonalSummary {
  targetEpisode: number;
  latestDrawnEpisode: number;
  isDrawPendingWindow: boolean;
  equippedBadgeKey: string | null;
  weeklyBudget: number | null;
  portfolio: {
    totalGames: number;
    purchasedCount: number;
    uniqueCoverageCount: number;
    coveragePercent: number;
    balanceScore: number;
    balanceGrade: PortfolioBalanceReport['balanceGrade'];
    overheatedCount: number;
  };
  latestRecap: {
    episode: number;
    status: 'PENDING' | 'SCORED' | 'EMPTY';
    totalGames: number;
    winCount: number;
    bestRank: number | null;
    totalPrize: number;
  };
  imminentAchievement: UserAchievementView | null;
}

export interface BacktestNearMissItem {
  episode: number;
  drawDate: string | null;
  winningNumbers: number[];
  bonus: number;
  matchCount: number;
  bonusMatched: boolean;
  rank: number | null;
  prizeAmount: number;
}

export interface BacktestSimulationResponse {
  numbers: number[];
  totalDraws: number;
  totalCost: number;
  totalPrize: number;
  roiPercent: number;
  rankCounts: Record<'1' | '2' | '3' | '4' | '5', number>;
  totalWins: number;
  bestRank: number | null;
  bestEpisode: number | null;
  recent100Wins: number;
  nearMissTop3: BacktestNearMissItem[];
  newlyUnlockedAchievements: AchievementDefinition[];
}

export interface MyReportEpisode {
  episode: number;
  drawDate: string | null;
  status: 'PENDING' | 'SCORED';
  winningNumbers: number[];
  bonus: number | null;
  totalGames: number;
  purchasedGames: number;
  winCount: number;
  totalCost: number;
  purchasedCost: number;
  totalPrize: number;
  items: Array<
    PortfolioItem & {
      nearMissNumbers: number[];
    }
  >;
}

export interface MyReportResponse {
  range: 'all' | '10w' | '3m';
  latestDrawnEpisode: number;
  isDrawPendingWindow: boolean;
  weeklyBudget: number | null;
  optInLedger: {
    allGamesCount: number;
    allTotalCost: number;
    allTotalPrize: number;
    allRoiPercent: number;
    purchasedGamesCount: number;
    purchasedTotalCost: number;
    purchasedTotalPrize: number;
    purchasedRoiPercent: number;
    bestRank: number | null;
    totalWins: number;
  };
  strategyHistory: Array<{
    key: string;
    label: string;
    totalGames: number;
    scoredGames: number;
    avgMatchCount: number;
    winCount: number;
  }>;
  episodes: MyReportEpisode[];
  newlyUnlockedAchievements: AchievementDefinition[];
}

export const ACHIEVEMENTS_UNLOCKED_EVENT = 'hactto:achievements-unlocked';
export const EQUIPPED_BADGE_CHANGED_EVENT = 'hactto:equipped-badge-changed';

export function dispatchAchievementsUnlocked(
  achievements?: AchievementDefinition[],
) {
  if (!achievements || achievements.length === 0) return;
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<AchievementDefinition[]>(ACHIEVEMENTS_UNLOCKED_EVENT, {
      detail: achievements,
    }),
  );
}

export function dispatchEquippedBadgeChanged(equippedBadgeKey: string | null) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<string | null>(EQUIPPED_BADGE_CHANGED_EVENT, {
      detail: equippedBadgeKey,
    }),
  );
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (json && (json.message || json.error)) ||
      '요청 처리 중 오류가 발생했습니다.';
    throw new Error(Array.isArray(message) ? message[0] : String(message));
  }
  return (json?.data ?? json) as T;
}

export async function fetchDashboardSummary(): Promise<DashboardPersonalSummary> {
  const res = await authFetch(
    `${API_BASE_URL}/workspace/dashboard-summary?t=${Date.now()}`,
    { cache: 'no-store' },
  );
  return parseApiResponse<DashboardPersonalSummary>(res);
}

export async function fetchPortfolio(
  episode?: number,
): Promise<PortfolioResponse> {
  const qs = episode
    ? `?episode=${episode}&t=${Date.now()}`
    : `?t=${Date.now()}`;
  const res = await authFetch(`${API_BASE_URL}/workspace/portfolio${qs}`, {
    cache: 'no-store',
  });
  return parseApiResponse<PortfolioResponse>(res);
}

export async function addPortfolioItem(payload: {
  numbers: number[];
  targetEpisode?: number;
  source?: 'GENERATE' | 'ANALYZE' | 'BACKTEST' | 'SCAN' | 'MANUAL';
  algorithmKey?: string;
  memo?: string;
  isPurchased?: boolean;
  promoteCandidateIfExists?: boolean;
}): Promise<{
  item: PortfolioItem;
  promoted?: boolean;
  newlyUnlockedAchievements: AchievementDefinition[];
}> {
  const res = await authFetch(`${API_BASE_URL}/workspace/portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<{
    item: PortfolioItem;
    promoted?: boolean;
    newlyUnlockedAchievements: AchievementDefinition[];
  }>(res);
  dispatchAchievementsUnlocked(data.newlyUnlockedAchievements);
  return data;
}

export async function updatePortfolioItem(
  id: number,
  payload: { isPurchased?: boolean; memo?: string },
): Promise<{
  item: PortfolioItem;
  newlyUnlockedAchievements: AchievementDefinition[];
}> {
  const res = await authFetch(`${API_BASE_URL}/workspace/portfolio/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<{
    item: PortfolioItem;
    newlyUnlockedAchievements: AchievementDefinition[];
  }>(res);
  dispatchAchievementsUnlocked(data.newlyUnlockedAchievements);
  return data;
}

export async function reorderPortfolioItems(
  items: Array<{ id: number; isPurchased: boolean; sortOrder: number }>,
): Promise<{
  updatedCount: number;
  newlyUnlockedAchievements: AchievementDefinition[];
}> {
  const res = await authFetch(`${API_BASE_URL}/workspace/portfolio/reorder`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  const data = await parseApiResponse<{
    updatedCount: number;
    newlyUnlockedAchievements: AchievementDefinition[];
  }>(res);
  dispatchAchievementsUnlocked(data.newlyUnlockedAchievements);
  return data;
}

export async function deletePortfolioItem(
  id: number,
): Promise<{ deletedId: number }> {
  const res = await authFetch(`${API_BASE_URL}/workspace/portfolio/${id}`, {
    method: 'DELETE',
  });
  return parseApiResponse<{ deletedId: number }>(res);
}

export async function simulateBacktest(
  numbers: number[],
  isAuthenticated: boolean,
): Promise<BacktestSimulationResponse> {
  const fetcher = isAuthenticated ? authFetch : fetch;
  const res = await fetcher(`${API_BASE_URL}/backtest/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ numbers }),
  });
  const data = await parseApiResponse<BacktestSimulationResponse>(res);
  dispatchAchievementsUnlocked(data.newlyUnlockedAchievements);
  return data;
}

export async function fetchMyReport(
  range: 'all' | '10w' | '3m' = 'all',
): Promise<MyReportResponse> {
  const res = await authFetch(
    `${API_BASE_URL}/workspace/my-report?range=${range}&t=${Date.now()}`,
    { cache: 'no-store' },
  );
  const data = await parseApiResponse<MyReportResponse>(res);
  dispatchAchievementsUnlocked(data.newlyUnlockedAchievements);
  return data;
}

export async function updateWeeklyBudget(
  weeklyBudget: number | null,
): Promise<{ weeklyBudget: number | null }> {
  const res = await authFetch(`${API_BASE_URL}/workspace/budget`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weeklyBudget }),
  });
  return parseApiResponse<{ weeklyBudget: number | null }>(res);
}

export async function fetchAchievements(): Promise<AchievementsOverview> {
  const res = await authFetch(`${API_BASE_URL}/achievements?t=${Date.now()}`, {
    cache: 'no-store',
  });
  return parseApiResponse<AchievementsOverview>(res);
}

export async function equipBadge(
  achievementKey: string | null,
): Promise<{ equippedBadgeKey: string | null }> {
  const res = await authFetch(`${API_BASE_URL}/achievements/equip`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ achievementKey }),
  });
  const data = await parseApiResponse<{ equippedBadgeKey: string | null }>(res);
  dispatchEquippedBadgeChanged(data.equippedBadgeKey);
  return data;
}
