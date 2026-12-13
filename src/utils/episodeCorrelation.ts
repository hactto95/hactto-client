import type { WinningNumber } from '../types.ts';

export interface PairCorrelation {
  carryoverNumbers: number[];
  bonusCarryoverNumbers: number[];
  neighborNumbers: number[];
  sumDelta: number;
  overlapCount: number;
  jaccard: number;
}

export interface CorrelatedEpisodeItem {
  episode: number;
  numbers: number[];
  mainNumbers: number[];
  bonusNumber: number | null;
  correlation: PairCorrelation | null;
  carryoverStreaks: Record<number, number>;
}

export interface CorrelationSummary {
  episodeCount: number;
  avgCarryover: number;
  carryoverHitRate: number;
  avgNeighbor: number;
  avgAbsSumDelta: number;
  maxStreakNumber: number | null;
  maxStreakLength: number;
}

export interface CorrelationSeriesResult {
  items: CorrelatedEpisodeItem[];
  summary: CorrelationSummary;
}

function getSortedMainNumbers(numbers: number[]): number[] {
  return numbers.slice(0, 6).sort((a, b) => a - b);
}

function sumNumbers(numbers: number[]): number {
  let total = 0;
  for (const n of numbers) {
    total += n;
  }
  return total;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function analyzeEpisodePairCorrelation(
  current: WinningNumber,
  previous: WinningNumber,
): PairCorrelation {
  const currentMain = getSortedMainNumbers(current.numbers);
  const prevMain = getSortedMainNumbers(previous.numbers);
  const prevMainSet = new Set<number>(prevMain);
  const prevBonus =
    typeof previous.numbers[6] === 'number' ? previous.numbers[6] : undefined;

  const carryoverNumbers = currentMain.filter((n) => prevMainSet.has(n));
  const carryoverSet = new Set<number>(carryoverNumbers);

  const bonusCarryoverNumbers =
    prevBonus !== undefined
      ? currentMain.filter((n) => n === prevBonus && !carryoverSet.has(n))
      : [];
  const bonusCarryoverSet = new Set<number>(bonusCarryoverNumbers);

  const neighborNumbers = currentMain.filter(
    (n) =>
      !carryoverSet.has(n) &&
      !bonusCarryoverSet.has(n) &&
      (prevMainSet.has(n - 1) || prevMainSet.has(n + 1)),
  );

  const sumDelta = sumNumbers(currentMain) - sumNumbers(prevMain);
  const overlapCount = carryoverNumbers.length;
  const unionCount = 12 - overlapCount;
  const jaccard =
    unionCount > 0 ? Math.round((overlapCount / unionCount) * 1000) / 1000 : 0;

  return {
    carryoverNumbers,
    bonusCarryoverNumbers,
    neighborNumbers,
    sumDelta,
    overlapCount,
    jaccard,
  };
}

export function buildCorrelationSeries(
  winningNumbers: WinningNumber[],
  windowSize?: number,
): CorrelationSeriesResult {
  const validSorted = winningNumbers
    .filter(
      (ep) =>
        ep.isDrawn !== false &&
        Array.isArray(ep.numbers) &&
        ep.numbers.length >= 6,
    )
    .sort((a, b) => a.episode - b.episode);

  const ascendingItems: CorrelatedEpisodeItem[] = [];
  let prevStreaks: Record<number, number> = {};

  for (let i = 0; i < validSorted.length; i += 1) {
    const ep = validSorted[i];
    const mainNumbers = getSortedMainNumbers(ep.numbers);
    const bonusNumber =
      typeof ep.numbers[6] === 'number' ? ep.numbers[6] : null;
    const correlation =
      i === 0
        ? null
        : analyzeEpisodePairCorrelation(ep, validSorted[i - 1]);

    const carryoverStreaks: Record<number, number> = {};
    for (const num of mainNumbers) {
      carryoverStreaks[num] = (prevStreaks[num] ?? 0) + 1;
    }
    prevStreaks = carryoverStreaks;

    ascendingItems.push({
      episode: ep.episode,
      numbers: ep.numbers,
      mainNumbers,
      bonusNumber,
      correlation,
      carryoverStreaks,
    });
  }

  const descendingItems = ascendingItems.reverse();
  const items =
    windowSize !== undefined
      ? descendingItems.slice(0, Math.max(0, windowSize))
      : descendingItems;

  const correlatedItems = items.filter(
    (item): item is CorrelatedEpisodeItem & { correlation: PairCorrelation } =>
      item.correlation !== null,
  );

  const episodeCount = correlatedItems.length;
  let totalCarryover = 0;
  let carryoverHits = 0;
  let totalNeighbor = 0;
  let totalAbsSumDelta = 0;

  for (const item of correlatedItems) {
    const { carryoverNumbers, neighborNumbers, sumDelta } = item.correlation;
    totalCarryover += carryoverNumbers.length;
    if (carryoverNumbers.length > 0) {
      carryoverHits += 1;
    }
    totalNeighbor += neighborNumbers.length;
    totalAbsSumDelta += Math.abs(sumDelta);
  }

  let maxStreakNumber: number | null = null;
  let maxStreakLength = 0;

  for (const item of items) {
    for (const [numStr, streak] of Object.entries(item.carryoverStreaks)) {
      if (streak > maxStreakLength) {
        maxStreakLength = streak;
        maxStreakNumber = Number(numStr);
      }
    }
  }

  const summary: CorrelationSummary = {
    episodeCount,
    avgCarryover:
      episodeCount > 0 ? roundTo(totalCarryover / episodeCount, 2) : 0,
    carryoverHitRate:
      episodeCount > 0
        ? roundTo((carryoverHits / episodeCount) * 100, 1)
        : 0,
    avgNeighbor:
      episodeCount > 0 ? roundTo(totalNeighbor / episodeCount, 2) : 0,
    avgAbsSumDelta:
      episodeCount > 0 ? roundTo(totalAbsSumDelta / episodeCount, 2) : 0,
    maxStreakNumber,
    maxStreakLength,
  };

  return {
    items,
    summary,
  };
}
