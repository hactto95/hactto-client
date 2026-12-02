import type { ShortsDayType } from '../types/shorts-manifest.types';

export function resolveBgmTrackPath(
  dayType: ShortsDayType,
  overrideTrack?: string,
): string {
  if (overrideTrack) return overrideTrack;
  if (dayType === 'FRI_RECOMMEND') return '/audio/bgm/recommend-tech.mp3';
  if (dayType === 'SAT_WEATHER') return '/audio/bgm/recommend-tech.mp3';
  if (dayType === 'SUN_REVIEW') return '/audio/bgm/review-chill.mp3';
  return '/audio/bgm/quiz-upbeat.mp3';
}
