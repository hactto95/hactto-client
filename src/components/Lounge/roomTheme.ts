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
  selectedCardBg: string;
  selectedBorder: string;
  paneBorder: string;
  accentBar: string;
  iconBox: string;
  titleActive: string;
  tagBadge: string;
  watermarkColor: string;
  headerBg: string;
  aiCardSurface: string;
  aiBadge: string;
  aiBullet: string;
  aiIconText: string;
  aiButtonActive: string;
  aiButtonHover: string;
  aiEmptyHint: string;
  shortDescription?: string;
}

const ROOM_THEMES: Record<string, RoomVisualTheme> = {
  carryover: {
    Icon: CarryoverTopicIcon,
    cardBg:
      'bg-gradient-to-br from-sky-500/[0.08] via-surface/65 to-cyan-500/[0.04]',
    selectedCardBg:
      'bg-gradient-to-r from-sky-500/[0.16] via-sky-500/[0.09] to-sky-500/[0.14]',
    selectedBorder: 'border-sky-400/65 ring-1 ring-sky-400/25',
    paneBorder: 'border-sky-400/45',
    accentBar: 'bg-sky-400',
    iconBox: 'bg-sky-500/15 border-sky-400/30 text-sky-500 dark:text-sky-300',
    titleActive: 'text-sky-500 dark:text-sky-300',
    tagBadge: 'bg-sky-500/12 border-sky-400/25 text-sky-600 dark:text-sky-300',
    watermarkColor: 'text-sky-400',
    headerBg:
      'bg-gradient-to-r from-sky-500/[0.11] via-sky-500/[0.04] to-transparent',
    aiCardSurface:
      'border-sky-400/35 bg-gradient-to-br from-sky-500/10 via-card/90 to-cyan-500/5',
    aiBadge: 'bg-sky-500/15 border-sky-400/35 text-sky-600 dark:text-sky-300',
    aiBullet: 'bg-sky-500',
    aiIconText: 'text-sky-500 dark:text-sky-400',
    aiButtonActive:
      'border-sky-400/45 bg-sky-500/15 text-sky-600 dark:text-sky-300',
    aiButtonHover: 'hover:border-sky-400/35',
    aiEmptyHint:
      '직전 회차 당첨번호 기반 이월수·이웃수 의견을 남겨보시면 매일 23:00 AI 사회자가 주제 관련 핵심만 정리해 드립니다.',
    shortDescription: '직전 당첨번호 이월·이웃수 토론',
  },
  'hot-cold': {
    Icon: HotColdTopicIcon,
    cardBg:
      'bg-gradient-to-br from-rose-500/[0.08] via-surface/65 to-blue-500/[0.06]',
    selectedCardBg:
      'bg-gradient-to-r from-rose-500/[0.16] via-rose-500/[0.09] to-sky-500/[0.12]',
    selectedBorder: 'border-rose-400/65 ring-1 ring-rose-400/25',
    paneBorder: 'border-rose-400/45',
    accentBar: 'bg-gradient-to-b from-rose-400 to-sky-400',
    iconBox:
      'bg-rose-500/15 border-rose-400/30 text-rose-500 dark:text-rose-300',
    titleActive: 'text-rose-500 dark:text-rose-300',
    tagBadge:
      'bg-rose-500/12 border-rose-400/25 text-rose-600 dark:text-rose-300',
    watermarkColor: 'text-rose-400',
    headerBg:
      'bg-gradient-to-r from-rose-500/[0.11] via-rose-500/[0.04] to-transparent',
    aiCardSurface:
      'border-rose-400/35 bg-gradient-to-br from-rose-500/10 via-card/90 to-sky-500/5',
    aiBadge:
      'bg-rose-500/15 border-rose-400/35 text-rose-600 dark:text-rose-300',
    aiBullet: 'bg-rose-500',
    aiIconText: 'text-rose-500 dark:text-rose-400',
    aiButtonActive:
      'border-rose-400/45 bg-rose-500/15 text-rose-600 dark:text-rose-300',
    aiButtonHover: 'hover:border-rose-400/35',
    aiEmptyHint:
      '최근 빈출 열번호나 장기 미출현 냉번호 반등 의견을 남겨보시면 매일 23:00 AI 사회자가 핵심만 정리해 드립니다.',
    shortDescription: '최근 빈출 열번호·장기 미출현 냉번호',
  },
  'pattern-strategy': {
    Icon: PatternGridTopicIcon,
    cardBg:
      'bg-gradient-to-br from-amber-500/[0.08] via-surface/65 to-orange-500/[0.04]',
    selectedCardBg:
      'bg-gradient-to-r from-amber-500/[0.16] via-amber-500/[0.09] to-amber-500/[0.14]',
    selectedBorder: 'border-amber-400/65 ring-1 ring-amber-400/25',
    paneBorder: 'border-amber-400/45',
    accentBar: 'bg-amber-400',
    iconBox:
      'bg-amber-500/15 border-amber-400/30 text-amber-600 dark:text-amber-300',
    titleActive: 'text-amber-600 dark:text-amber-300',
    tagBadge:
      'bg-amber-500/12 border-amber-400/25 text-amber-600 dark:text-amber-300',
    watermarkColor: 'text-amber-400',
    headerBg:
      'bg-gradient-to-r from-amber-500/[0.11] via-amber-500/[0.04] to-transparent',
    aiCardSurface:
      'border-amber-400/35 bg-gradient-to-br from-amber-500/10 via-card/90 to-orange-500/5',
    aiBadge:
      'bg-amber-500/15 border-amber-400/35 text-amber-600 dark:text-amber-300',
    aiBullet: 'bg-amber-500',
    aiIconText: 'text-amber-500 dark:text-amber-400',
    aiButtonActive:
      'border-amber-400/45 bg-amber-500/15 text-amber-600 dark:text-amber-300',
    aiButtonHover: 'hover:border-amber-400/35',
    aiEmptyHint:
      '구간 분포·멸구간·홀짝·끝수·합계 전략 의견을 남겨보시면 매일 23:00 AI 사회자가 핵심만 정리해 드립니다.',
    shortDescription: '구간 분포·홀짝·끝수·AC값 분석',
  },
  'algorithm-pick': {
    Icon: AlgorithmCpuTopicIcon,
    cardBg:
      'bg-gradient-to-br from-violet-500/[0.09] via-surface/65 to-fuchsia-500/[0.04]',
    selectedCardBg:
      'bg-gradient-to-r from-violet-500/[0.16] via-violet-500/[0.09] to-violet-500/[0.14]',
    selectedBorder: 'border-violet-400/65 ring-1 ring-violet-400/25',
    paneBorder: 'border-violet-400/45',
    accentBar: 'bg-violet-400',
    iconBox:
      'bg-violet-500/15 border-violet-400/30 text-violet-600 dark:text-violet-300',
    titleActive: 'text-violet-600 dark:text-violet-300',
    tagBadge:
      'bg-violet-500/12 border-violet-400/25 text-violet-600 dark:text-violet-300',
    watermarkColor: 'text-violet-400',
    headerBg:
      'bg-gradient-to-r from-violet-500/[0.11] via-violet-500/[0.04] to-transparent',
    aiCardSurface:
      'border-violet-400/35 bg-gradient-to-br from-violet-500/10 via-card/90 to-fuchsia-500/5',
    aiBadge:
      'bg-violet-500/15 border-violet-400/35 text-violet-600 dark:text-violet-300',
    aiBullet: 'bg-violet-500',
    aiIconText: 'text-violet-500 dark:text-violet-400',
    aiButtonActive:
      'border-violet-400/45 bg-violet-500/15 text-violet-600 dark:text-violet-300',
    aiButtonHover: 'hover:border-violet-400/35',
    aiEmptyHint:
      '예측 알고리즘 비교나 6번호 조합 피드백을 남겨보시면 매일 23:00 AI 사회자가 핵심만 정리해 드립니다.',
    shortDescription: '예측 조합·백테스트 공유 및 피드백',
  },
  'free-lounge': {
    Icon: FreeLoungeTopicIcon,
    cardBg:
      'bg-gradient-to-br from-emerald-500/[0.08] via-surface/65 to-teal-500/[0.04]',
    selectedCardBg:
      'bg-gradient-to-r from-emerald-500/[0.16] via-emerald-500/[0.09] to-emerald-500/[0.14]',
    selectedBorder: 'border-emerald-400/65 ring-1 ring-emerald-400/25',
    paneBorder: 'border-emerald-400/45',
    accentBar: 'bg-emerald-400',
    iconBox:
      'bg-emerald-500/15 border-emerald-400/30 text-emerald-600 dark:text-emerald-300',
    titleActive: 'text-emerald-600 dark:text-emerald-300',
    tagBadge:
      'bg-emerald-500/12 border-emerald-400/25 text-emerald-600 dark:text-emerald-300',
    watermarkColor: 'text-emerald-400',
    headerBg:
      'bg-gradient-to-r from-emerald-500/[0.11] via-emerald-500/[0.04] to-transparent',
    aiCardSurface:
      'border-emerald-400/35 bg-gradient-to-br from-emerald-500/10 via-card/90 to-teal-500/5',
    aiBadge:
      'bg-emerald-500/15 border-emerald-400/35 text-emerald-600 dark:text-emerald-300',
    aiBullet: 'bg-emerald-500',
    aiIconText: 'text-emerald-500 dark:text-emerald-400',
    aiButtonActive:
      'border-emerald-400/45 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    aiButtonHover: 'hover:border-emerald-400/35',
    aiEmptyHint:
      '꿈해몽·직관 픽·명당·구매 전략 등 로또 아이디어를 남겨보시면 매일 23:00 AI 사회자가 핵심만 정리해 드립니다.',
    shortDescription: '꿈해몽·직관 픽·명당·계절 수다',
  },
};

export function getRoomVisualTheme(slug?: string | null): RoomVisualTheme {
  if (slug && ROOM_THEMES[slug]) {
    return ROOM_THEMES[slug];
  }
  return ROOM_THEMES.carryover;
}
