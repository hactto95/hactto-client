export type TriviaShortsDayType =
  | 'MON_TRIVIA'
  | 'TUE_TRIVIA'
  | 'WED_TRIVIA'
  | 'THU_TRIVIA';

export type ShortsDayType =
  | TriviaShortsDayType
  | 'FRI_RECOMMEND'
  | 'SAT_WEATHER'
  | 'SUN_REVIEW';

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
  trivia?: ShortsTriviaPayload;
  recommendation?: ShortsRecommendationPayload;
  review?: ShortsReviewPayload;
  weather?: ShortsWeatherPayload;
  scenes: ShortsSceneManifest[];
}

export interface YoutubeShortsJobRecord {
  id: string;
  episode: number;
  dayType: ShortsDayType;
  status: ShortsJobStatus;
  title: string;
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
