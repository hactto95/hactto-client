import type { WinningNumber } from '../types.ts';

export type AnomalyTagCode =
  | 'HIGH_SUM'
  | 'LOW_SUM'
  | 'DECADE_CLUSTER'
  | 'EXTREME_HIGH_LOW'
  | 'EXTREME_ODD_EVEN'
  | 'LOW_AC'
  | 'CONSECUTIVE_CLUSTER';

export type AnomalySeverity = 'NORMAL' | 'CAUTION' | 'EXTREME';

export interface AnomalyTagMeta {
  code: AnomalyTagCode;
  label: string;
  shortLabel: string;
  description: string;
  criteria: string;
  badgeClass: string;
  /** Theoretical occurrence probability in Lotto 6/45 (%) */
  theoreticalRate: number;
}

export interface WilsonCI {
  /** Empirical rate in 0..1 */
  rate: number;
  /** Lower bound of CI in 0..1 */
  lower: number;
  /** Upper bound of CI in 0..1 */
  upper: number;
}

export interface EpisodeAnomalyMetrics {
  sum: number;
  low: number;
  high: number;
  odd: number;
  even: number;
  ac: number;
  decadeCounts: [number, number, number, number, number];
  maxDecade: number;
  emptyDecades: number;
  decadeHhi: number;
  maxRunLen: number;
  consecutiveGroups: number;
}

export interface EpisodeAnomalyZScores {
  sum: number;
  highLow: number;
  oddEven: number;
  decadeHhi: number;
  ac: number;
  groups: {
    magnitude: number;
    parity: number;
    spatialSpread: number;
    spacingComplexity: number;
  };
}

export interface EpisodeAnomalyResult {
  episode: number;
  numbers: number[];
  winningNumber: WinningNumber;
  severity: AnomalySeverity;
  isAnomaly: boolean;
  compositeZ: number;
  anomalyScore: number;
  tags: AnomalyTagCode[];
  tagDetails: Partial<Record<AnomalyTagCode, string>>;
  metrics: EpisodeAnomalyMetrics;
  zScores: EpisodeAnomalyZScores;
}

export interface TagMatrixRow {
  code: AnomalyTagCode;
  label: string;
  criteria: string;
  /** Theoretical probability (%) */
  theoreticalRate: number;
  /** Observed empirical rate (%) */
  actualRate: number;
  count: number;
  averageCycle: number | null;
  lastEpisode: number | null;
  currentGap: number | null;
}

export interface HazardBin {
  label: string;
  minGap: number;
  maxGap: number | null;
  count: number;
  total: number;
  ci: WilsonCI;
  isCurrentBin: boolean;
}

export interface TransitionStat {
  count: number;
  total: number;
  ci: WilsonCI;
}

export interface MarkovTransitionStats {
  anomalyToAnomaly: TransitionStat;
  normalToAnomaly: TransitionStat;
  currentState: 'ANOMALY' | 'NORMAL' | null;
  currentStateTransition: TransitionStat | null;
}

export interface GapHistogramBin {
  gap: number;
  label: string;
  count: number;
}

export interface AnomalyCycleStats {
  averageGap: number | null;
  medianGap: number | null;
  minGap: number | null;
  maxGap: number | null;
  currentGap: number | null;
  lastAnomalyEpisode: number | null;
  gapHistogram: GapHistogramBin[];
}

export interface AnomalyReport {
  totalEpisodes: number;
  anomalyCount: number;
  cautionCount: number;
  /** Empirical anomaly base rate in 0..1 */
  baseRate: number;
  latestEpisode: EpisodeAnomalyResult | null;
  /** All analyzed episodes sorted ascending by episode */
  episodes: EpisodeAnomalyResult[];
  /** Official anomaly episodes sorted descending (latest first) */
  anomalyEpisodes: EpisodeAnomalyResult[];
  cycleStats: AnomalyCycleStats;
  markov: MarkovTransitionStats;
  hazardBins: HazardBin[];
  tagMatrix: TagMatrixRow[];
}

export const ANOMALY_TAG_ORDER: readonly AnomalyTagCode[] = [
  'HIGH_SUM',
  'LOW_SUM',
  'DECADE_CLUSTER',
  'EXTREME_HIGH_LOW',
  'EXTREME_ODD_EVEN',
  'LOW_AC',
  'CONSECUTIVE_CLUSTER',
] as const;

export const ANOMALY_TAG_META: Record<AnomalyTagCode, AnomalyTagMeta> = {
  HIGH_SUM: {
    code: 'HIGH_SUM',
    label: '초고합계',
    shortLabel: '고합계',
    description: '당첨번호 6개의 합계가 평균(138) 대비 크게 높은 회차',
    criteria: '총합 ≥ 180',
    badgeClass:
      'bg-rose-500/12 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35 dark:border-rose-500/30',
    theoreticalRate: 9.2,
  },
  LOW_SUM: {
    code: 'LOW_SUM',
    label: '초저합계',
    shortLabel: '저합계',
    description: '당첨번호 6개의 합계가 평균(138) 대비 크게 낮은 회차',
    criteria: '총합 ≤ 95',
    badgeClass:
      'bg-sky-500/12 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/35 dark:border-sky-500/30',
    theoreticalRate: 9.2,
  },
  DECADE_CLUSTER: {
    code: 'DECADE_CLUSTER',
    label: '번호대 편중',
    shortLabel: '구간편중',
    description: '특정 10번대 구간에 번호가 집중되거나 빈 구간이 과도한 회차',
    criteria: '단일 구간 ≥ 4개 또는 빈 구간 ≥ 2 & 최대 ≥ 3',
    badgeClass:
      'bg-amber-500/15 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 dark:border-amber-500/30',
    theoreticalRate: 13.8,
  },
  EXTREME_HIGH_LOW: {
    code: 'EXTREME_HIGH_LOW',
    label: '극단 고저비',
    shortLabel: '극단고저',
    description: '저번호(1~22) 또는 고번호(23~45)로 6개 모두 쏠린 회차',
    criteria: '고저비 6:0 또는 0:6',
    badgeClass:
      'bg-orange-500/14 dark:bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/40 dark:border-orange-500/30',
    theoreticalRate: 2.9,
  },
  EXTREME_ODD_EVEN: {
    code: 'EXTREME_ODD_EVEN',
    label: '극단 홀짝비',
    shortLabel: '극단홀짝',
    description: '홀수 또는 짝수로 6개 번호가 모두 통일된 회차',
    criteria: '홀짝비 6:0 또는 0:6',
    badgeClass:
      'bg-purple-500/12 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35 dark:border-purple-500/30',
    theoreticalRate: 2.7,
  },
  LOW_AC: {
    code: 'LOW_AC',
    label: '저복잡도 (저AC)',
    shortLabel: '저AC',
    description: '번호 간 간격 패턴이 단순하게 반복되는 낮은 AC값 회차',
    criteria: 'AC ≤ 4',
    badgeClass:
      'bg-cyan-500/12 dark:bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/40 dark:border-cyan-500/30',
    theoreticalRate: 6.8,
  },
  CONSECUTIVE_CLUSTER: {
    code: 'CONSECUTIVE_CLUSTER',
    label: '연번 밀집',
    shortLabel: '연번밀집',
    description: '3연번 이상이 출현하거나 2연번 이상 쌍이 2개 이상 발생한 회차',
    criteria: '3연번 이상 또는 연번쌍 ≥ 2개',
    badgeClass:
      'bg-emerald-500/12 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 dark:border-emerald-500/30',
    theoreticalRate: 6.9,
  },
};

/**
 * Fixed theoretical Lotto 6/45 population parameters.
 * Immutable constants ensure historical episode anomaly labels never flip
 * when new weekly draws are appended.
 */
export const THEORETICAL_PARAMS = {
  sum: { mean: 138, std: 31.14 },
  highLowDiff: { mean: 1.87, std: 1.46 },
  oddEvenDiff: { mean: 1.87, std: 1.46 },
  decadeHhi: { mean: 0.289, std: 0.088 },
  ac: { mean: 7.75, std: 1.62 },
} as const;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes Wilson score confidence interval for a binomial proportion.
 * Returns rate, lower, and upper in 0..1 ratio.
 */
export function wilsonConfidenceInterval(
  successes: number,
  total: number,
  z = 1.96,
): WilsonCI {
  if (total <= 0) {
    return { rate: 0, lower: 0, upper: 0 };
  }

  const clampedSuccesses = Math.max(0, Math.min(successes, total));
  const p = clampedSuccesses / total;
  const z2 = z * z;
  const denom = 1 + z2 / total;
  const center = (p + z2 / (2 * total)) / denom;
  const margin =
    (z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total))) / denom;

  return {
    rate: roundTo(p, 4),
    lower: roundTo(Math.max(0, center - margin), 4),
    upper: roundTo(Math.min(1, center + margin), 4),
  };
}

function extractMetrics(wn: WinningNumber): EpisodeAnomalyMetrics {
  const main = wn.numbers
    .slice(0, 6)
    .slice()
    .sort((a, b) => a - b);

  const analysis = wn.analysis;

  const sum = analysis ? analysis.sum : main.reduce((acc, n) => acc + n, 0);

  const decadeCounts: [number, number, number, number, number] = analysis
    ? [
        analysis.cnt0s,
        analysis.cnt10s,
        analysis.cnt20s,
        analysis.cnt30s,
        analysis.cnt40s,
      ]
    : [
        main.filter((n) => n <= 9).length,
        main.filter((n) => n >= 10 && n <= 19).length,
        main.filter((n) => n >= 20 && n <= 29).length,
        main.filter((n) => n >= 30 && n <= 39).length,
        main.filter((n) => n >= 40).length,
      ];

  const odd = analysis ? analysis.odd : main.filter((n) => n % 2 === 1).length;
  const even = analysis ? analysis.even : 6 - odd;

  const low = analysis ? analysis.low : main.filter((n) => n <= 22).length;
  const high = analysis ? analysis.high : 6 - low;

  let ac: number;
  if (analysis) {
    ac = analysis.ac;
  } else {
    const diffs = new Set<number>();
    for (let i = 0; i < main.length; i += 1) {
      for (let j = i + 1; j < main.length; j += 1) {
        diffs.add(main[j] - main[i]);
      }
    }
    ac = Math.max(0, diffs.size - 5);
  }

  let consecutive: number[][];
  if (analysis) {
    consecutive = analysis.consecutive;
  } else {
    consecutive = [];
    if (main.length > 0) {
      let run: number[] = [main[0]];
      for (let i = 1; i < main.length; i += 1) {
        if (main[i] === main[i - 1] + 1) {
          run.push(main[i]);
        } else {
          if (run.length >= 2) consecutive.push(run);
          run = [main[i]];
        }
      }
      if (run.length >= 2) consecutive.push(run);
    }
  }

  const maxDecade = Math.max(...decadeCounts);
  const emptyDecades = decadeCounts.filter((c) => c === 0).length;
  const decadeHhi = roundTo(
    decadeCounts.reduce((acc, c) => acc + (c / 6) ** 2, 0),
    4,
  );
  const maxRunLen = consecutive.reduce(
    (max, run) => Math.max(max, run.length),
    1,
  );
  const consecutiveGroups = consecutive.length;

  return {
    sum,
    low,
    high,
    odd,
    even,
    ac,
    decadeCounts,
    maxDecade,
    emptyDecades,
    decadeHhi,
    maxRunLen,
    consecutiveGroups,
  };
}

/**
 * Analyzes a single Lotto 6/45 episode using fixed theoretical population parameters
 * and multicollinearity-aware grouped Z-scores.
 */
export function analyzeEpisodeAnomaly(wn: WinningNumber): EpisodeAnomalyResult {
  const metrics = extractMetrics(wn);

  const zSum =
    (metrics.sum - THEORETICAL_PARAMS.sum.mean) / THEORETICAL_PARAMS.sum.std;
  const zHighLow =
    (Math.abs(metrics.high - metrics.low) -
      THEORETICAL_PARAMS.highLowDiff.mean) /
    THEORETICAL_PARAMS.highLowDiff.std;
  const zOddEven =
    (Math.abs(metrics.odd - metrics.even) -
      THEORETICAL_PARAMS.oddEvenDiff.mean) /
    THEORETICAL_PARAMS.oddEvenDiff.std;
  const zDecadeHhi =
    (metrics.decadeHhi - THEORETICAL_PARAMS.decadeHhi.mean) /
    THEORETICAL_PARAMS.decadeHhi.std;
  const zAc =
    (metrics.ac - THEORETICAL_PARAMS.ac.mean) / THEORETICAL_PARAMS.ac.std;

  const gMagnitude = Math.max(Math.abs(zSum), Math.abs(zHighLow));
  const gParity = Math.abs(zOddEven);
  const gSpatialSpread = Math.abs(zDecadeHhi);
  const gSpacingComplexity = Math.max(0, -zAc);

  const compositeZ = roundTo(
    Math.sqrt(
      (gMagnitude ** 2 +
        gParity ** 2 +
        gSpatialSpread ** 2 +
        gSpacingComplexity ** 2) /
        4,
    ),
    2,
  );

  const tags: AnomalyTagCode[] = [];
  const tagDetails: Partial<Record<AnomalyTagCode, string>> = {};

  if (metrics.sum >= 180) {
    tags.push('HIGH_SUM');
    tagDetails.HIGH_SUM = `총합 ${metrics.sum}`;
  }
  if (metrics.sum <= 95) {
    tags.push('LOW_SUM');
    tagDetails.LOW_SUM = `총합 ${metrics.sum}`;
  }
  if (
    metrics.maxDecade >= 4 ||
    (metrics.emptyDecades >= 2 && metrics.maxDecade >= 3)
  ) {
    tags.push('DECADE_CLUSTER');
    tagDetails.DECADE_CLUSTER = `최대 ${metrics.maxDecade}개 · 빈구간 ${metrics.emptyDecades}`;
  }
  if (metrics.low === 6 || metrics.high === 6) {
    tags.push('EXTREME_HIGH_LOW');
    tagDetails.EXTREME_HIGH_LOW = `고저 ${metrics.low}:${metrics.high}`;
  }
  if (metrics.odd === 6 || metrics.even === 6) {
    tags.push('EXTREME_ODD_EVEN');
    tagDetails.EXTREME_ODD_EVEN = `홀짝 ${metrics.odd}:${metrics.even}`;
  }
  if (metrics.ac <= 4) {
    tags.push('LOW_AC');
    tagDetails.LOW_AC = `AC ${metrics.ac}`;
  }
  if (metrics.maxRunLen >= 3 || metrics.consecutiveGroups >= 2) {
    tags.push('CONSECUTIVE_CLUSTER');
    tagDetails.CONSECUTIVE_CLUSTER =
      metrics.maxRunLen >= 3
        ? `${metrics.maxRunLen}연번`
        : `연번 ${metrics.consecutiveGroups}쌍`;
  }

  const baseScore = (compositeZ / 2.8) * 100;
  const tagBoost =
    tags.length >= 2 ? (tags.length - 1) * 12 : tags.length === 1 ? 6 : 0;
  const anomalyScore = Math.min(
    100,
    Math.max(0, Math.round(baseScore + tagBoost)),
  );

  let severity: AnomalySeverity = 'NORMAL';
  if (tags.length >= 2 || compositeZ >= 2.2) {
    severity = 'EXTREME';
  } else if (tags.length === 1 || compositeZ >= 1.7) {
    severity = 'CAUTION';
  }

  const isAnomaly = tags.length >= 2 || compositeZ >= 2.0;

  return {
    episode: wn.episode,
    numbers: wn.numbers,
    winningNumber: wn,
    severity,
    isAnomaly,
    compositeZ,
    anomalyScore,
    tags,
    tagDetails,
    metrics,
    zScores: {
      sum: roundTo(zSum, 2),
      highLow: roundTo(zHighLow, 2),
      oddEven: roundTo(zOddEven, 2),
      decadeHhi: roundTo(zDecadeHhi, 2),
      ac: roundTo(zAc, 2),
      groups: {
        magnitude: roundTo(gMagnitude, 2),
        parity: roundTo(gParity, 2),
        spatialSpread: roundTo(gSpatialSpread, 2),
        spacingComplexity: roundTo(gSpacingComplexity, 2),
      },
    },
  };
}

function computeMedian(sortedValues: number[]): number | null {
  if (sortedValues.length === 0) return null;
  const mid = Math.floor(sortedValues.length / 2);
  if (sortedValues.length % 2 === 1) {
    return sortedValues[mid];
  }
  return roundTo((sortedValues[mid - 1] + sortedValues[mid]) / 2, 1);
}

interface MutableHazardBin {
  label: string;
  minGap: number;
  maxGap: number | null;
  count: number;
  total: number;
}

const MIN_HAZARD_BIN_TOTAL = 15;

function buildAdaptiveHazardBins(
  episodes: EpisodeAnomalyResult[],
  currentGap: number | null,
): HazardBin[] {
  const bins: MutableHazardBin[] = [
    { label: '0~2회', minGap: 0, maxGap: 2, count: 0, total: 0 },
    { label: '3~5회', minGap: 3, maxGap: 5, count: 0, total: 0 },
    { label: '6~9회', minGap: 6, maxGap: 9, count: 0, total: 0 },
    { label: '10회+', minGap: 10, maxGap: null, count: 0, total: 0 },
  ];

  let lastAnomalyIdx = -1;
  for (let i = 0; i < episodes.length; i += 1) {
    const ep = episodes[i];
    if (lastAnomalyIdx >= 0) {
      const elapsedBefore = i - lastAnomalyIdx - 1;
      const target = bins.find(
        (b) =>
          elapsedBefore >= b.minGap &&
          (b.maxGap === null || elapsedBefore <= b.maxGap),
      );
      if (target) {
        target.total += 1;
        if (ep.isAnomaly) {
          target.count += 1;
        }
      }
    }
    if (ep.isAnomaly) {
      lastAnomalyIdx = i;
    }
  }

  while (
    bins.length > 1 &&
    bins[bins.length - 1].total < MIN_HAZARD_BIN_TOTAL
  ) {
    const tail = bins.pop()!;
    const prev = bins[bins.length - 1];
    prev.count += tail.count;
    prev.total += tail.total;
    prev.maxGap = null;
    prev.label = `${prev.minGap}회+`;
  }

  return bins.map((b) => ({
    label: b.label,
    minGap: b.minGap,
    maxGap: b.maxGap,
    count: b.count,
    total: b.total,
    ci: wilsonConfidenceInterval(b.count, b.total),
    isCurrentBin:
      currentGap !== null &&
      currentGap >= b.minGap &&
      (b.maxGap === null || currentGap <= b.maxGap),
  }));
}

/**
 * Builds the complete anomaly analytics report from historical winning numbers.
 */
export function buildAnomalyReport(
  winningNumbers: WinningNumber[],
): AnomalyReport {
  const validSorted = winningNumbers
    .filter(
      (wn) =>
        wn.isDrawn !== false &&
        Array.isArray(wn.numbers) &&
        wn.numbers.length >= 6,
    )
    .slice()
    .sort((a, b) => a.episode - b.episode);

  const episodes = validSorted.map((wn) => analyzeEpisodeAnomaly(wn));
  const totalEpisodes = episodes.length;
  const anomalyEpisodesAsc = episodes.filter((ep) => ep.isAnomaly);
  const anomalyEpisodes = anomalyEpisodesAsc.slice().reverse();
  const anomalyCount = anomalyEpisodesAsc.length;
  const cautionCount = episodes.filter(
    (ep) => ep.severity === 'CAUTION',
  ).length;
  const baseRate =
    totalEpisodes > 0 ? roundTo(anomalyCount / totalEpisodes, 4) : 0;
  const latestEpisode = totalEpisodes > 0 ? episodes[totalEpisodes - 1] : null;

  // Cycle statistics
  const gaps: number[] = [];
  for (let i = 1; i < anomalyEpisodesAsc.length; i += 1) {
    gaps.push(
      anomalyEpisodesAsc[i].episode - anomalyEpisodesAsc[i - 1].episode,
    );
  }
  const sortedGaps = gaps.slice().sort((a, b) => a - b);
  const averageGap =
    gaps.length > 0
      ? roundTo(gaps.reduce((acc, g) => acc + g, 0) / gaps.length, 1)
      : null;
  const medianGap = computeMedian(sortedGaps);
  const minGap = sortedGaps.length > 0 ? sortedGaps[0] : null;
  const maxGap =
    sortedGaps.length > 0 ? sortedGaps[sortedGaps.length - 1] : null;
  const lastAnomalyEpisode =
    anomalyEpisodesAsc.length > 0
      ? anomalyEpisodesAsc[anomalyEpisodesAsc.length - 1].episode
      : null;
  const currentGap =
    latestEpisode !== null && lastAnomalyEpisode !== null
      ? latestEpisode.episode - lastAnomalyEpisode
      : null;

  const gapCountMap = new Map<number, number>();
  for (const g of gaps) {
    gapCountMap.set(g, (gapCountMap.get(g) ?? 0) + 1);
  }
  const gapHistogram: GapHistogramBin[] = [];
  if (maxGap !== null) {
    for (let g = 1; g <= maxGap; g += 1) {
      gapHistogram.push({
        gap: g,
        label: `${g}회`,
        count: gapCountMap.get(g) ?? 0,
      });
    }
  }

  const cycleStats: AnomalyCycleStats = {
    averageGap,
    medianGap,
    minGap,
    maxGap,
    currentGap,
    lastAnomalyEpisode,
    gapHistogram,
  };

  // Aggregate-only Markov transitions
  let anomToAnomCount = 0;
  let anomTotal = 0;
  let normToAnomCount = 0;
  let normTotal = 0;

  for (let i = 1; i < episodes.length; i += 1) {
    const prev = episodes[i - 1];
    const curr = episodes[i];
    if (prev.isAnomaly) {
      anomTotal += 1;
      if (curr.isAnomaly) anomToAnomCount += 1;
    } else {
      normTotal += 1;
      if (curr.isAnomaly) normToAnomCount += 1;
    }
  }

  const anomalyToAnomaly: TransitionStat = {
    count: anomToAnomCount,
    total: anomTotal,
    ci: wilsonConfidenceInterval(anomToAnomCount, anomTotal),
  };
  const normalToAnomaly: TransitionStat = {
    count: normToAnomCount,
    total: normTotal,
    ci: wilsonConfidenceInterval(normToAnomCount, normTotal),
  };

  const currentState: 'ANOMALY' | 'NORMAL' | null =
    latestEpisode === null
      ? null
      : latestEpisode.isAnomaly
        ? 'ANOMALY'
        : 'NORMAL';
  const currentStateTransition: TransitionStat | null =
    currentState === null
      ? null
      : currentState === 'ANOMALY'
        ? anomalyToAnomaly
        : normalToAnomaly;

  const markov: MarkovTransitionStats = {
    anomalyToAnomaly,
    normalToAnomaly,
    currentState,
    currentStateTransition,
  };

  // Adaptive hazard bins
  const hazardBins = buildAdaptiveHazardBins(episodes, currentGap);

  // 7-tag matrix
  const tagMatrix: TagMatrixRow[] = ANOMALY_TAG_ORDER.map((code) => {
    const meta = ANOMALY_TAG_META[code];
    const matched = episodes.filter((ep) => ep.tags.includes(code));
    const count = matched.length;
    const actualRate =
      totalEpisodes > 0 ? roundTo((count / totalEpisodes) * 100, 2) : 0;

    let tagAverageCycle: number | null = null;
    if (matched.length >= 2) {
      let gapSum = 0;
      for (let i = 1; i < matched.length; i += 1) {
        gapSum += matched[i].episode - matched[i - 1].episode;
      }
      tagAverageCycle = roundTo(gapSum / (matched.length - 1), 1);
    }

    const lastEp =
      matched.length > 0 ? matched[matched.length - 1].episode : null;
    const tagCurrentGap =
      lastEp !== null && latestEpisode !== null
        ? latestEpisode.episode - lastEp
        : null;

    return {
      code,
      label: meta.label,
      criteria: meta.criteria,
      theoreticalRate: meta.theoreticalRate,
      actualRate,
      count,
      averageCycle: tagAverageCycle,
      lastEpisode: lastEp,
      currentGap: tagCurrentGap,
    };
  });

  return {
    totalEpisodes,
    anomalyCount,
    cautionCount,
    baseRate,
    latestEpisode,
    episodes,
    anomalyEpisodes,
    cycleStats,
    markov,
    hazardBins,
    tagMatrix,
  };
}
