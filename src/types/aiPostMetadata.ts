export const AI_POST_TYPES = {
  WEEKLY_KNOWHOW: 'WEEKLY_KNOWHOW',
  QUANT_ANALYSIS: 'QUANT_ANALYSIS',
} as const;

export type AiPostType = (typeof AI_POST_TYPES)[keyof typeof AI_POST_TYPES];

export type DeltaDirection = 'up' | 'down' | 'same';

export interface WeeklyKnowhowMetadata {
  schemaVersion: 1;
  type: 'WEEKLY_KNOWHOW';
  targetRound: number;
  onePick: {
    numbers: number[];
    algorithmName: string;
    sum: number;
    oddEvenRatio: string;
    lowHighRatio: string;
    ac: number;
  };
  weatherSimilarity?: {
    satShortsJobId: string;
    youtubeVideoId: string | null;
    youtubeShortsUrl: string | null;
    todayDate: string;
    todayWeather: string;
    matchedEpisode: number;
    matchedDate: string;
    matchedWeather: string;
    similarityPercent: number;
    matchedWinningNumbers: number[];
    matchedBonusNumber: number;
    overlappingNumbers: number[];
  };
}

export interface MetricDelta {
  current: number;
  previous: number;
  allTimeAvg: number;
  diffFromPrevious: number;
  diffFromAvg: number;
  directionFromPrevious: DeltaDirection;
  directionFromAvg: DeltaDirection;
}

export interface QuantSectionDelta {
  label: string;
  currentCount: number;
  allTimeAvg: number;
  diffFromAvg: number;
  direction: DeltaDirection;
}

export interface QuantTrendPoint {
  episode: number;
  ac: number;
  sum: number;
  odd: number;
  even: number;
}

export interface QuantAnalysisMetadata {
  schemaVersion: 1;
  type: 'QUANT_ANALYSIS';
  round: number;
  nextRound: number;
  totalRoundsAnalyzed: number;
  winningNumbers: number[];
  bonusNumber: number;
  metrics: {
    ac: MetricDelta;
    sum: MetricDelta & { zScore: number };
    oddCount: MetricDelta;
    highCount: MetricDelta;
    sumLastDigits: MetricDelta;
    consecutive: MetricDelta;
  };
  sections: QuantSectionDelta[];
  recentTrend: QuantTrendPoint[];
  nextRoundForecast: {
    targetAcRange: [number, number];
    targetSumRange: [number, number];
    recommendedOddEven: string[];
    underrepresentedSections: string[];
    overheatedSections: string[];
  };
}

export type AiPostMetadata = WeeklyKnowhowMetadata | QuantAnalysisMetadata;

export function parseAiPostMetadata(
  raw?: string | null,
): AiPostMetadata | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schemaVersion !== 1) return null;
    if (parsed.type === 'WEEKLY_KNOWHOW' || parsed.type === 'QUANT_ANALYSIS') {
      return parsed as AiPostMetadata;
    }
    return null;
  } catch {
    return null;
  }
}

export function getLottoBallColorClass(num: number): string {
  if (num <= 10) return 'bg-[#f59e0b] text-white';
  if (num <= 20) return 'bg-[#3182f6] text-white';
  if (num <= 30) return 'bg-[#ef4444] text-white';
  if (num <= 40) return 'bg-[#6b7280] text-white';
  return 'bg-[#10b981] text-white';
}
