import type { ShortsDayType } from '../types/shorts-manifest.types';

export function resolveBgmTrackPath(
  dayType: ShortsDayType,
  overrideTrack?: string,
): string {
  if (overrideTrack) return overrideTrack;
  if (
    dayType === 'FRI_RECOMMEND' ||
    dayType === 'FRI_PREMIUM_ANALYSIS' ||
    dayType === 'MON_EVENING_TREND' ||
    dayType === 'THU_EVENING_SIGNAL' ||
    dayType === 'SAT_WEATHER' ||
    dayType === 'SAT_USER_WINNERS' ||
    dayType === 'SUN_WINNING_PREMIUM'
  ) {
    return '/audio/bgm/recommend-tech.mp3';
  }
  if (dayType === 'SUN_REVIEW') return '/audio/bgm/review-chill.mp3';
  return '/audio/bgm/quiz-upbeat.mp3';
}
