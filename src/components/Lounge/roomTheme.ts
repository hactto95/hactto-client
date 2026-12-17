import type { ComponentType } from 'react';
import {
  AlgorithmCpuTopicIcon,
  CarryoverTopicIcon,
  FreeLoungeTopicIcon,
  HotColdTopicIcon,
  PatternGridTopicIcon,
} from './LoungeIcons';

export interface RoomVisualTheme {
  Icon: ComponentType<{ className?: string }>;
  cardBg: string;
  selectedBorder: string;
  accentBar: string;
  iconBox: string;
  titleActive: string;
  tagBadge: string;
  watermarkColor: string;
  headerBg: string;
  shortDescription?: string;
}

const ROOM_THEMES: Record<string, RoomVisualTheme> = {
  carryover: {
    Icon: CarryoverTopicIcon,
    cardBg:
      'bg-gradient-to-br from-sky-500/[0.08] via-surface/65 to-cyan-500/[0.04]',
    selectedBorder: 'border-sky-400/55 ring-1 ring-sky-400/25',
    accentBar: 'bg-sky-400',
    iconBox: 'bg-sky-500/15 border-sky-400/30 text-sky-500 dark:text-sky-300',
    titleActive: 'text-sky-500 dark:text-sky-300',
    tagBadge: 'bg-sky-500/12 border-sky-400/25 text-sky-600 dark:text-sky-300',
    watermarkColor: 'text-sky-400',
    headerBg:
      'bg-gradient-to-r from-sky-500/[0.09] via-transparent to-transparent',
    shortDescription: '직전 당첨번호 이월·이웃수 토론',
  },
  'hot-cold': {
    Icon: HotColdTopicIcon,
    cardBg:
      'bg-gradient-to-br from-rose-500/[0.08] via-surface/65 to-blue-500/[0.06]',
    selectedBorder: 'border-rose-400/55 ring-1 ring-rose-400/25',
    accentBar: 'bg-gradient-to-b from-rose-400 to-sky-400',
    iconBox:
      'bg-rose-500/15 border-rose-400/30 text-rose-500 dark:text-rose-300',
    titleActive: 'text-rose-500 dark:text-rose-300',
    tagBadge:
      'bg-rose-500/12 border-rose-400/25 text-rose-600 dark:text-rose-300',
    watermarkColor: 'text-rose-400',
    headerBg:
      'bg-gradient-to-r from-rose-500/[0.09] via-transparent to-transparent',
    shortDescription: '최근 빈출 열번호·장기 미출현 냉번호',
  },
  'pattern-strategy': {
    Icon: PatternGridTopicIcon,
    cardBg:
      'bg-gradient-to-br from-amber-500/[0.08] via-surface/65 to-orange-500/[0.04]',
    selectedBorder: 'border-amber-400/55 ring-1 ring-amber-400/25',
    accentBar: 'bg-amber-400',
    iconBox:
      'bg-amber-500/15 border-amber-400/30 text-amber-600 dark:text-amber-300',
    titleActive: 'text-amber-600 dark:text-amber-300',
    tagBadge:
      'bg-amber-500/12 border-amber-400/25 text-amber-600 dark:text-amber-300',
    watermarkColor: 'text-amber-400',
    headerBg:
      'bg-gradient-to-r from-amber-500/[0.09] via-transparent to-transparent',
    shortDescription: '구간 분포·홀짝·끝수·AC값 분석',
  },
  'algorithm-pick': {
    Icon: AlgorithmCpuTopicIcon,
    cardBg:
      'bg-gradient-to-br from-violet-500/[0.09] via-surface/65 to-fuchsia-500/[0.04]',
    selectedBorder: 'border-violet-400/55 ring-1 ring-violet-400/25',
    accentBar: 'bg-violet-400',
    iconBox:
      'bg-violet-500/15 border-violet-400/30 text-violet-600 dark:text-violet-300',
    titleActive: 'text-violet-600 dark:text-violet-300',
    tagBadge:
      'bg-violet-500/12 border-violet-400/25 text-violet-600 dark:text-violet-300',
    watermarkColor: 'text-violet-400',
    headerBg:
      'bg-gradient-to-r from-violet-500/[0.09] via-transparent to-transparent',
    shortDescription: '예측 조합·백테스트 공유 및 피드백',
  },
  'free-lounge': {
    Icon: FreeLoungeTopicIcon,
    cardBg:
      'bg-gradient-to-br from-emerald-500/[0.08] via-surface/65 to-teal-500/[0.04]',
    selectedBorder: 'border-emerald-400/55 ring-1 ring-emerald-400/25',
    accentBar: 'bg-emerald-400',
    iconBox:
      'bg-emerald-500/15 border-emerald-400/30 text-emerald-600 dark:text-emerald-300',
    titleActive: 'text-emerald-600 dark:text-emerald-300',
    tagBadge:
      'bg-emerald-500/12 border-emerald-400/25 text-emerald-600 dark:text-emerald-300',
    watermarkColor: 'text-emerald-400',
    headerBg:
      'bg-gradient-to-r from-emerald-500/[0.09] via-transparent to-transparent',
    shortDescription: '꿈해몽·직관 픽·명당·계절 수다',
  },
};

export function getRoomVisualTheme(slug?: string | null): RoomVisualTheme {
  if (slug && ROOM_THEMES[slug]) {
    return ROOM_THEMES[slug];
  }
  return ROOM_THEMES.carryover;
}
