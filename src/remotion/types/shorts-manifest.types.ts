export type TriviaShortsDayType =
  | 'MON_TRIVIA'
  | 'TUE_TRIVIA'
  | 'WED_TRIVIA'
  | 'THU_TRIVIA';

export type ShortsDayType =
  | TriviaShortsDayType
  | 'MON_EVENING_TREND'
  | 'TUE_EVENING_BACKTEST'
  | 'WED_EVENING_FACTCHECK'
  | 'WED_EVENING_ANOMALY'
  | 'THU_EVENING_SIGNAL'
  | 'FRI_RECOMMEND'
  | 'FRI_PREMIUM_ANALYSIS'
  | 'SAT_WEATHER'
  | 'SAT_USER_WINNERS'
  | 'SUN_REVIEW'
  | 'SUN_WINNING_PREMIUM';

export function isTriviaDayType(
  dayType: string,
): dayType is TriviaShortsDayType {
  return (
    dayType === 'MON_TRIVIA' ||
    dayType === 'TUE_TRIVIA' ||
    dayType === 'WED_TRIVIA' ||
    dayType === 'THU_TRIVIA'
  );
}

export type ShortsJobStatus =
  | 'READY_FOR_REVIEW'
  | 'DISPATCHED'
  | 'RENDERING'
  | 'UPLOADED'
  | 'FAILED';

export interface ShortsSceneManifest {
  id: string;
  type: 'INTRO' | 'BODY' | 'OUTRO';
  narration: string;
  subtitle: string;
  audioBase64?: string;
  audioUrl?: string;
  speechDurationMs?: number;
  speechDurationFrames?: number;
  postSpeechHoldMs?: number;
  durationMs: number;
  durationInFrames: number;
  startFrame: number;
  visualData?: Record<string, unknown>;
}

export interface ShortsTriviaPayload {
  id: string;
  category?: string;
  categoryLabel: string;
  difficulty: string;
  question: string;
  options: string[];
  answer: string;
  funFactTitle: string;
  explanation: string;
  triviaCycle?: number;
}

export interface ShortsRecommendedGame {
  label: string;
  numbers: number[];
  matchWithPrevious: number;
  sourceType: 'ALGORITHM' | 'HISTORICAL_PATTERN' | 'HYBRID';
  sourceName: string;
  description: string;
  tier?: 'PREMIUM' | 'STANDARD';
}

export interface ShortsRecommendationPayload {
  episode: number;
  prevRound: number;
  recentHotNumbers: number[];
  recentColdNumbers: number[];
  recommendedGames: ShortsRecommendedGame[];
  bestPickGame: {
    label: string;
    numbers: number[];
    sourceName: string;
    reason: string;
    tier?: 'PREMIUM' | 'STANDARD';
  };
}

export interface ShortsGameMatchComparison {
  label: string;
  sourceName: string;
  numbers: number[];
  matchedNumbers: number[];
  bonusMatched: boolean;
  nearMissNumbers: number[];
  matchCount: number;
  rankLabel: string;
}

export interface ShortsReviewPayload {
  episode: number;
  winningNumbers: number[];
  bonusNumber: number;
  oddEvenRatio: string;
  highLowRatio: string;
  sumTotal: number;
  acValue: number;
  carryOverNumbers: number[];
  consecutivePairs: string[];
  gameComparisons: ShortsGameMatchComparison[];
}

export interface ShortsWeatherMatchItem {
  rank: number;
  episode: number;
  drawDate: string;
  similarityPercent: number;
  weather: {
    minTemp: number;
    maxTemp: number;
    avgHumidity: number;
    conditionLabel: string;
    skyCode?: 'CLEAR' | 'PARTLY_CLOUDY' | 'OVERCAST';
  };
  winningNumbers: number[];
  bonusNumber: number;
}

export interface ShortsWeatherPayload {
  episode: number;
  todayDate: string;
  todayWeather: {
    minTemp: number;
    maxTemp: number;
    avgHumidity: number;
    conditionLabel: string;
    skyCode: 'CLEAR' | 'PARTLY_CLOUDY' | 'OVERCAST';
  };
  matchedEpisode: number;
  matchedDate: string;
  matchedWeather: {
    minTemp: number;
    maxTemp: number;
    avgHumidity: number;
    conditionLabel: string;
  };
  similarityPercent: number;
  matchedWinningNumbers: number[];
  matchedBonusNumber: number;
  fridayOnePick: {
    label: string;
    sourceName: string;
    numbers: number[];
    tier?: 'PREMIUM' | 'STANDARD';
  };
  overlappingNumbers: number[];
  topMatches?: ShortsWeatherMatchItem[];
  topThreeCommonNumbers?: Array<{ number: number; count: number }>;
}

export interface ShortsEveningAnomalyPayload {
  targetEpisode: number;
  latestEpisode: number;
  totalEpisodes: number;
  anomalyCount: number;
  cautionCount?: number;
  baseRatePercent: number;
  latestSummary: {
    episode: number;
    numbers: number[];
    severity: 'NORMAL' | 'CAUTION' | 'EXTREME';
    isAnomaly: boolean;
    compositeZ: number;
    anomalyScore: number;
    tags: Array<{ code: string; label: string; detail: string }>;
  };
  cycleStats: {
    currentGap: number;
    averageGap: number | null;
    medianGap: number | null;
    lastAnomalyEpisode: number | null;
  };
  thisWeekProbability: {
    theoreticalAnomalyPercent: number;
    theoreticalNormalPercent: number;
    markovState: 'ANOMALY' | 'NORMAL';
    markovRatePercent: number;
    markovCiLowerPercent: number;
    markovCiUpperPercent: number;
    markovSampleLabel: string;
    currentHazardBinLabel: string;
    hazardRatePercent: number;
    hazardCiLowerPercent: number;
    hazardCiUpperPercent: number;
    hazardSampleLabel: string;
  };
  topWatchedTags: Array<{
    code: string;
    label: string;
    criteria: string;
    theoreticalRate: number;
    actualRate: number;
    currentGap: number;
    averageCycle: number | null;
    overdueRatio: number;
  }>;
  highlightSummary: string;
}

export interface ShortsEveningDataPayload {
  variant: 'TREND' | 'FACTCHECK' | 'ANOMALY';
  trend?: {
    latestEpisode: number;
    recentWindow: number;
    hotTop5: Array<{ number: number; count: number }>;
    coldTop5: Array<{ number: number; droughtRounds: number }>;
    decadeSummary: Array<{ label: string; count: number; percent: number }>;
    highlightNote: string;
  };
  factcheck?: {
    topicKey: string;
    mythTitle: string;
    question: string;
    verdict: 'O' | 'X' | 'CONDITIONAL';
    verdictLabel: string;
    actualPercent: number;
    matchedCount: number;
    totalEpisodes: number;
    evidenceSummary: string;
  };
  anomaly?: ShortsEveningAnomalyPayload;
}

export interface ShortsEveningSimSignalPayload {
  variant: 'BACKTEST' | 'AI_SIGNAL';
  backtest?: {
    topicKey: string;
    title: string;
    hookQuestion: string;
    numbers: number[];
    totalEpisodesTested: number;
    win1: number;
    win2: number;
    win3: number;
    win4: number;
    win5: number;
    totalWins: number;
    bestRankLabel: string;
    winRatePercent: number;
    summaryLine: string;
  };
  aiSignal?: {
    prevEpisode: number;
    targetEpisode: number;
    prevWinningNumbers: number[];
    prevBonusNumber: number;
    mvpAlgorithmName: string;
    mvpTier: 'PREMIUM' | 'STANDARD';
    mvpNumbers: number[];
    matchedNumbers: number[];
    bonusMatched: boolean;
    matchCount: number;
    isFallback: boolean;
    nextPatternTeaser: string;
  };
}

export interface ShortsUserWinnerEntry {
  id: number;
  displayName: string;
  createdAtLabel: string;
  rank: 1 | 2 | 3 | 4 | 5 | null;
  rankLabel: string;
  matchedCount: number;
  bonusMatched: boolean;
  numbers: number[];
  matchedNumbers: number[];
  sourceType: 'ALGORITHM' | 'PERSONAL';
  shortLabel: string;
  tier: 'PREMIUM' | 'STANDARD' | 'PERSONAL';
}

export interface ShortsUserWinnersPayload {
  episode: number;
  mode: 'WINNERS' | 'NEAR_MISS';
  winningNumbers: number[];
  bonusNumber: number;
  totalGeneratedGames: number;
  totalWinners: number;
  bestRank: 1 | 2 | 3 | 4 | 5 | null;
  rankCounts: {
    rank1: number;
    rank2: number;
    rank3: number;
    rank4: number;
    rank5: number;
  };
  nearMissCount: number;
  maxMatchCount: number;
  drawProfile: {
    sum: number;
    oddCount: number;
    evenCount: number;
    consecutivePairs: number;
    carryOverCount: number;
    missingDecades: string[];
    decadeCounts: {
      d1: number;
      d10: number;
      d20: number;
      d30: number;
      d40: number;
    };
  };
  featuredEntries: ShortsUserWinnerEntry[];
}

export interface ShortsFridayPremiumPayload {
  mode?: 'FRIDAY_GAME_E' | 'SUNDAY_WINNING';
  episode: number;
  sourceJobId: string;
  morningVideoId: string | null;
  morningShortsUrl: string | null;
  gameLabel: string;
  algorithmName: string;
  tier: 'PREMIUM' | 'STANDARD';
  numbers: number[];
  bonusNumber?: number;
  profileClassification?: '정석 균형형' | '부분 편중형' | '희귀 이례형';
  stats: {
    sum: number;
    oddCount: number;
    evenCount: number;
    lowCount: number;
    highCount: number;
    acValue: number;
  };
  geometry: {
    shapeType: string;
    shapeSummary: string;
    patternScore: number;
    coverageRatio: number;
    occupiedRows: number;
    occupiedCols: number;
    points: Array<{ number: number; row: number; col: number }>;
    centroid?: { row: number; col: number };
    paths?: {
      sequential: [number, number][];
      mst: [number, number][];
      hull: number[];
    };
  };
  cooccurrence: {
    connectivityScore: number;
    graphDensity: number;
    topPairs: Array<{ pair: [number, number]; strength: number }>;
  };
  historicalSim: {
    totalEpisodesTested: number;
    win1: number;
    win2: number;
    win3: number;
    win4: number;
    win5: number;
    totalWins: number;
    bestRankLabel: string;
  };
  summaryLine: string;
}

export type ShortsHighlightColorPreset =
  | 'yellow'
  | 'cyan'
  | 'coral'
  | 'lime'
  | 'amber';

export interface ShortsThumbnailHighlightItem {
  keyword: string;
  color?: ShortsHighlightColorPreset;
}

export interface ShortsThumbnailConfig {
  headline?: string;
  highlightKeyword?: string;
  highlights?: ShortsThumbnailHighlightItem[];
  topBadge?: string;
  subCaption?: string;
}

export interface ShortsThumbnailSyncState {
  status: 'IDLE' | 'SYNCING' | 'APPLIED' | 'FAILED';
  requestedAt?: string | null;
  updatedAt?: string | null;
  githubRunId?: string | null;
  error?: string | null;
}

export interface ShortsManifest {
  version: number;
  dayType: ShortsDayType;
  episode: number;
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  title: string;
  bgmTrack?: string;
  ttsVoice?: string;
  thumbnail?: ShortsThumbnailConfig;
  thumbnailSync?: ShortsThumbnailSyncState;
  trivia?: ShortsTriviaPayload;
  recommendation?: ShortsRecommendationPayload;
  review?: ShortsReviewPayload;
  weather?: ShortsWeatherPayload;
  eveningData?: ShortsEveningDataPayload;
  eveningSimSignal?: ShortsEveningSimSignalPayload;
  premiumAnalysis?: ShortsFridayPremiumPayload;
  userWinners?: ShortsUserWinnersPayload;
  scenes: ShortsSceneManifest[];
}

export interface YoutubeShortsJobRecord {
  id: string;
  episode: number;
  dayType: ShortsDayType;
  status: ShortsJobStatus;
  title: string;
  sourceJobId?: string | null;
  topicKey?: string | null;
  description: string;
  tags: string;
  triviaId?: string | null;
  triviaCycle?: number | null;
  totalFrames: number;
  githubRunId?: string | null;
  youtubeVideoId?: string | null;
  errorMessage?: string | null;
  scheduledUploadAt?: string | null;
  dispatchedAt?: string | null;
  uploadedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  manifest?: ShortsManifest;
}
