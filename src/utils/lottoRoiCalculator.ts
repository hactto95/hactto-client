/**
 * Korean Lotto 6/45 Tax & ROI Calculation Utilities
 * Reflects 2023+ Korean tax rules (지급청구일 기준):
 * - <= 2,000,000 KRW: tax-exempt (0%)
 * - > 2,000,000 KRW: deduct 1,000 KRW ticket cost per game,
 *   then 22% up to 300,000,000 KRW and 33% on excess over 300,000,000 KRW.
 */

export const LOTTO_GAME_COST_KRW = 1000;
export const TAX_EXEMPT_LIMIT_KRW = 2_000_000;
export const TAX_HIGH_BRACKET_KRW = 300_000_000;

export const DEFAULT_RANK_AMOUNTS: [number, number, number, number, number] = [
  2_000_000_000, 50_000_000, 1_500_000, 50_000, 5_000,
];

export interface RoiRowInput {
  episode: number | null;
  games: number;
  wins: [number, number, number, number, number];
  prizeSource: 'actual' | 'custom' | 'default';
  rankAmounts: [number, number, number, number, number];
}

export interface RoiSummaryResult {
  totalGames: number;
  totalCost: number;
  totalPrize: number;
  netProfit: number;
  roiPercent: number;
  totalWinsByRank: [number, number, number, number, number];
  rowPrizes: number[];
}

export function calculateAfterTaxPrize(
  grossPrize: number,
  costPerGame = LOTTO_GAME_COST_KRW,
): number {
  if (!Number.isFinite(grossPrize) || grossPrize <= 0) return 0;
  const gross = Math.trunc(grossPrize);
  if (gross <= TAX_EXEMPT_LIMIT_KRW) {
    return gross;
  }
  const taxable = Math.max(0, gross - costPerGame);
  const lowBracket = Math.min(taxable, TAX_HIGH_BRACKET_KRW);
  const highBracket = Math.max(0, taxable - TAX_HIGH_BRACKET_KRW);
  const tax = Math.floor(lowBracket * 0.22 + highBracket * 0.33);
  return Math.max(0, gross - tax);
}

export function calculateRoiSummary(
  rows: RoiRowInput[],
  afterTax: boolean,
): RoiSummaryResult {
  let totalGames = 0;
  let totalPrize = 0;
  const totalWinsByRank: [number, number, number, number, number] = [
    0, 0, 0, 0, 0,
  ];
  const rowPrizes: number[] = [];

  for (const row of rows) {
    const games = Math.max(0, Math.trunc(row.games || 0));
    totalGames += games;

    let rowPrize = 0;
    for (let i = 0; i < 5; i++) {
      const winCount = Math.max(0, Math.trunc(row.wins[i] || 0));
      const unitGross = Math.max(0, Math.trunc(row.rankAmounts[i] || 0));
      const unitPrize = afterTax
        ? calculateAfterTaxPrize(unitGross)
        : unitGross;
      rowPrize += winCount * unitPrize;
      totalWinsByRank[i] += winCount;
    }
    rowPrizes.push(rowPrize);
    totalPrize += rowPrize;
  }

  const totalCost = totalGames * LOTTO_GAME_COST_KRW;
  const netProfit = totalPrize - totalCost;
  const roiPercent =
    totalCost > 0 ? Number(((netProfit / totalCost) * 100).toFixed(2)) : 0;

  return {
    totalGames,
    totalCost,
    totalPrize,
    netProfit,
    roiPercent,
    totalWinsByRank,
    rowPrizes,
  };
}

export function formatKrw(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '미집계';
  }
  return `${Math.trunc(amount).toLocaleString('ko-KR')}원`;
}

export function formatKrwCompact(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '미집계';
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 100_000_000) {
    const eok = abs / 100_000_000;
    return `${sign}${eok >= 100 ? Math.round(eok).toLocaleString('ko-KR') : eok.toFixed(1)}억원`;
  }
  if (abs >= 10_000) {
    const man = Math.round(abs / 10_000);
    return `${sign}${man.toLocaleString('ko-KR')}만원`;
  }
  return `${sign}${Math.trunc(abs).toLocaleString('ko-KR')}원`;
}

export function formatDrawDateYmd(
  ymd: string | null | undefined,
): string | null {
  if (!ymd || !/^\d{8}$/.test(ymd)) return null;
  return `${ymd.slice(0, 4)}.${ymd.slice(4, 6)}.${ymd.slice(6, 8)}`;
}
