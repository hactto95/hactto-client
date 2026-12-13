import type {
  ShortsDayType,
  ShortsHighlightColorPreset,
  ShortsManifest,
  ShortsThumbnailConfig,
} from '../types/shorts-manifest.types';

export const SHORTS_HIGHLIGHT_COLOR_PRESETS: ReadonlyArray<{
  id: ShortsHighlightColorPreset;
  label: string;
  hex: string;
}> = [
  { id: 'yellow', label: '옐로우', hex: '#fde047' },
  { id: 'cyan', label: '시안', hex: '#22d3ee' },
  { id: 'coral', label: '코랄레드', hex: '#fb7185' },
  { id: 'lime', label: '라임', hex: '#a3e635' },
  { id: 'amber', label: '앰버', hex: '#fbbf24' },
] as const;

export function resolveHighlightColorHex(
  preset?: ShortsHighlightColorPreset | string,
  fallbackHex = '#fde047',
): string {
  const found = SHORTS_HIGHLIGHT_COLOR_PRESETS.find((p) => p.id === preset);
  return found ? found.hex : fallbackHex;
}

export interface ResolvedShortsHighlight {
  keyword: string;
  color: ShortsHighlightColorPreset;
  hex: string;
}

export type ShortsThumbnailMotif =
  | 'QUIZ_MYSTERY'
  | 'HOT_COLD_SIGNAL'
  | 'BACKTEST_RESULT'
  | 'OX_FACTCHECK'
  | 'ANOMALY_RADAR'
  | 'AI_MVP_SIGNAL'
  | 'BLURRED_LOTTO_BALLS'
  | 'PREMIUM_GRID'
  | 'WEATHER_MATCH'
  | 'WINNER_REPORT'
  | 'REVIEW_HIT';

export interface ShortsThumbnailTheme {
  topBadge: string;
  subCaption: string;
  motif: ShortsThumbnailMotif;
  accentHex: string;
  accentSoftRgba: string;
  highlightHex: string;
  bgGradient: string;
  badgeBg: string;
  badgeText: string;
}

export interface DerivedShortsThumbnail {
  topBadge: string;
  headlineLines: string[];
  highlightKeyword: string;
  highlights: ResolvedShortsHighlight[];
  subCaption: string;
  theme: ShortsThumbnailTheme;
  isCustomOverride: boolean;
}

const DAY_TYPE_THEMES: Record<ShortsDayType, ShortsThumbnailTheme> = {
  MON_TRIVIA: {
    topBadge: '맞추면 상위 1% · 국내로또 퀴즈',
    subCaption: '정답은 영상 끝에서 공개됩니다',
    motif: 'QUIZ_MYSTERY',
    accentHex: '#818cf8',
    accentSoftRgba: 'rgba(129, 140, 248, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 20% 15%, #312e81 0%, #0f172a 52%, #020617 100%)',
    badgeBg: 'rgba(99, 102, 241, 0.28)',
    badgeText: '#e0e7ff',
  },
  MON_EVENING_TREND: {
    topBadge: '주간 출현 시그널 · 데이터 분석',
    subCaption: '최근 10회차 HOT · COLD 흐름 공개',
    motif: 'HOT_COLD_SIGNAL',
    accentHex: '#22d3ee',
    accentSoftRgba: 'rgba(34, 211, 238, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 80% 18%, #155e75 0%, #0f172a 55%, #020617 100%)',
    badgeBg: 'rgba(6, 182, 212, 0.25)',
    badgeText: '#cffafe',
  },
  TUE_TRIVIA: {
    topBadge: '맞추면 천재 · 숫자·수학 퀴즈',
    subCaption: '당신의 직감을 테스트해보세요',
    motif: 'QUIZ_MYSTERY',
    accentHex: '#c084fc',
    accentSoftRgba: 'rgba(192, 132, 252, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 22% 18%, #4c1d95 0%, #0f172a 54%, #020617 100%)',
    badgeBg: 'rgba(168, 85, 247, 0.28)',
    badgeText: '#f3e8ff',
  },
  TUE_EVENING_BACKTEST: {
    topBadge: '역대 전체 회차 · 극한 백테스트',
    subCaption: '1등부터 5등까지 실제 결과 공개',
    motif: 'BACKTEST_RESULT',
    accentHex: '#e879f9',
    accentSoftRgba: 'rgba(232, 121, 249, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 78% 16%, #701a75 0%, #0f172a 54%, #020617 100%)',
    badgeBg: 'rgba(217, 70, 239, 0.28)',
    badgeText: '#fae8ff',
  },
  WED_TRIVIA: {
    topBadge: '세계 로또 충격 실화 · 퀴즈',
    subCaption: '해외 복권의 놀라운 진실 확인',
    motif: 'QUIZ_MYSTERY',
    accentHex: '#60a5fa',
    accentSoftRgba: 'rgba(96, 165, 250, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 25% 15%, #1e3a8a 0%, #0f172a 55%, #020617 100%)',
    badgeBg: 'rgba(59, 130, 246, 0.28)',
    badgeText: '#dbeafe',
  },
  WED_EVENING_FACTCHECK: {
    topBadge: '로또 속설 O/X · DB 팩트체크',
    subCaption: '역대 전체 당첨 데이터로 직접 검증',
    motif: 'OX_FACTCHECK',
    accentHex: '#2dd4bf',
    accentSoftRgba: 'rgba(45, 212, 191, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 75% 18%, #115e59 0%, #0f172a 55%, #020617 100%)',
    badgeBg: 'rgba(20, 184, 166, 0.26)',
    badgeText: '#ccfbf1',
  },
  WED_EVENING_ANOMALY: {
    topBadge: '정량 이상 감지 · 금주 확률 리포트',
    subCaption: 'Z-Score · 마코프 · Hazard 정밀 분석',
    motif: 'ANOMALY_RADAR',
    accentHex: '#fb7185',
    accentSoftRgba: 'rgba(251, 113, 133, 0.3)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 78% 16%, #881337 0%, #0f172a 54%, #020617 100%)',
    badgeBg: 'rgba(244, 63, 94, 0.28)',
    badgeText: '#ffe4e6',
  },
  THU_TRIVIA: {
    topBadge: '확률·물리 미스터리 · 과학 퀴즈',
    subCaption: '추첨기 속 숨겨진 과학 원리 공개',
    motif: 'QUIZ_MYSTERY',
    accentHex: '#34d399',
    accentSoftRgba: 'rgba(52, 211, 153, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 22% 16%, #065f46 0%, #0f172a 54%, #020617 100%)',
    badgeBg: 'rgba(16, 185, 129, 0.26)',
    badgeText: '#d1fae5',
  },
  THU_EVENING_SIGNAL: {
    topBadge: 'AI 알고리즘 MVP · 내일 예고',
    subCaption: '직전 회차 최강 알고리즘 핵심 시그널',
    motif: 'AI_MVP_SIGNAL',
    accentHex: '#fb7185',
    accentSoftRgba: 'rgba(251, 113, 133, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 78% 18%, #881337 0%, #0f172a 54%, #020617 100%)',
    badgeBg: 'rgba(244, 63, 94, 0.28)',
    badgeText: '#ffe4e6',
  },
  FRI_RECOMMEND: {
    topBadge: 'AI 5조합 추천 · 원픽 번호 공개',
    subCaption: '핵또 알고리즘이 고른 핵심 번호 확인',
    motif: 'BLURRED_LOTTO_BALLS',
    accentHex: '#38bdf8',
    accentSoftRgba: 'rgba(56, 189, 248, 0.3)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 50% 16%, #0c4a6e 0%, #0f172a 55%, #020617 100%)',
    badgeBg: 'rgba(14, 165, 233, 0.28)',
    badgeText: '#e0f2fe',
  },
  FRI_PREMIUM_ANALYSIS: {
    topBadge: 'PREMIUM 7×7 · 게임 E 정밀 해부',
    subCaption: '용지 기하학 · 동반출현 심층 프로파일',
    motif: 'PREMIUM_GRID',
    accentHex: '#facc15',
    accentSoftRgba: 'rgba(250, 204, 21, 0.3)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 50% 15%, #713f12 0%, #111827 54%, #020617 100%)',
    badgeBg: 'rgba(234, 179, 8, 0.28)',
    badgeText: '#fef9c3',
  },
  SAT_WEATHER: {
    topBadge: '오늘 날씨 닮은 · 역대 1등 번호',
    subCaption: '기상 유사도 TOP 당첨번호 정면 비교',
    motif: 'WEATHER_MATCH',
    accentHex: '#38bdf8',
    accentSoftRgba: 'rgba(56, 189, 248, 0.28)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 30% 15%, #075985 0%, #0f172a 55%, #020617 100%)',
    badgeBg: 'rgba(56, 189, 248, 0.26)',
    badgeText: '#e0f2fe',
  },
  SAT_USER_WINNERS: {
    topBadge: '추첨 직후 · 이용자 당첨 리포트',
    subCaption: '이번 회차 실제 적중 결과 바로 확인',
    motif: 'WINNER_REPORT',
    accentHex: '#22d3ee',
    accentSoftRgba: 'rgba(34, 211, 238, 0.3)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 72% 16%, #164e63 0%, #0f172a 55%, #020617 100%)',
    badgeBg: 'rgba(6, 182, 212, 0.28)',
    badgeText: '#cffafe',
  },
  SUN_REVIEW: {
    topBadge: '1등 번호 분석 · AI 적중 복기',
    subCaption: '홀짝 · 총합 · AC값과 추천 적중 공개',
    motif: 'REVIEW_HIT',
    accentHex: '#fbbf24',
    accentSoftRgba: 'rgba(251, 191, 36, 0.3)',
    highlightHex: '#fef08a',
    bgGradient:
      'radial-gradient(circle at 50% 16%, #78350f 0%, #0f172a 54%, #020617 100%)',
    badgeBg: 'rgba(245, 158, 11, 0.28)',
    badgeText: '#fef3c7',
  },
  SUN_WINNING_PREMIUM: {
    topBadge: '1등 번호 · PREMIUM 역해부',
    subCaption: '실제 1등 조합의 7×7 기하학 패턴 공개',
    motif: 'PREMIUM_GRID',
    accentHex: '#facc15',
    accentSoftRgba: 'rgba(250, 204, 21, 0.32)',
    highlightHex: '#fde047',
    bgGradient:
      'radial-gradient(circle at 50% 14%, #713f12 0%, #0f172a 55%, #020617 100%)',
    badgeBg: 'rgba(234, 179, 8, 0.3)',
    badgeText: '#fef9c3',
  },
};

/**
 * Strip hashtags, OS emojis (Guardrail: avoid cross-OS emoji glyph mismatch),
 * trailing channel signatures, and redundant bracket prefixes from a YouTube title.
 */
export function sanitizeThumbnailTitle(rawTitle: string): string {
  return (
    String(rawTitle || '')
      // Remove hashtags (#Shorts, #로또 등)
      .replace(/#[^\s#]+/g, ' ')
      // Remove emoji / pictographic characters so Linux Playwright & macOS render identically
      .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, ' ')
      // Remove trailing "| 핵또" or "- 핵또"
      .replace(/\s*[|｜\-–—]\s*(핵또|HACTTO).*$/i, '')
      // Strip decorative brackets but keep inner text when helpful, or strip pure prefix tags like [핵또]
      .replace(/^\s*[[［(【]\s*(핵또|HACTTO|쇼츠|Shorts)\s*[\]］)】]\s*/gi, '')
      .replace(/[[［］\]【】]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/**
 * Split a sanitized Korean/English title into 2–3 balanced, punchy lines
 * (target ~8–11 chars per line) suitable for mobile 160px thumbnail legibility.
 */
export function splitHeadlineLines(
  text: string,
  maxLines = 3,
  targetCharsPerLine = 10,
): string[] {
  const explicitLines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (explicitLines.length > 1) {
    return explicitLines.slice(0, maxLines);
  }

  const single = explicitLines[0] || '이번 회차 핵심 분석';
  if (single.length <= targetCharsPerLine + 1) {
    return [single];
  }

  // Prefer splitting on strong separators (?, !, :, ·, ,) first if balanced
  const words = single.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    const chunkSize = Math.ceil(single.length / Math.min(maxLines, 2));
    const chunks: string[] = [];
    for (
      let i = 0;
      i < single.length && chunks.length < maxLines;
      i += chunkSize
    ) {
      chunks.push(single.slice(i, i + chunkSize));
    }
    return chunks;
  }

  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;

    const remainingWords = words.length - i - 1;
    const linesLeft = maxLines - lines.length - 1;

    if (current && candidate.length > targetCharsPerLine && linesLeft > 0) {
      lines.push(current);
      current = word;
    } else if (
      current &&
      /[?!:·,]$/.test(current) &&
      current.length >= 5 &&
      linesLeft > 0 &&
      remainingWords >= 0
    ) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }

  if (current) {
    lines.push(current);
  }

  // If truncated beyond maxLines, merge overflow cleanly into the last line (clamped)
  if (lines.length > maxLines) {
    const head = lines.slice(0, maxLines - 1);
    const tail = lines.slice(maxLines - 1).join(' ');
    return [...head, tail.length > 16 ? `${tail.slice(0, 15)}…` : tail];
  }

  return lines;
}

/**
 * Pick the highest-contrast curiosity token to highlight inside the headline.
 */
export function pickHighlightKeyword(
  lines: string[],
  overrideKeyword?: string,
): string {
  const trimmedOverride = overrideKeyword?.trim();
  if (trimmedOverride) return trimmedOverride;

  const joined = lines.join(' ');

  // 1. Prefer high-impact numbers/metrics (e.g., "1등", "1215회", "814만", "TOP 5", "100%", "O/X")
  const numericMatch = joined.match(
    /(TOP\s*\d+|\d+(?:[.,]\d+)?(?:만|억|%|배|등|회|개|조합|년)|O\/X|PREMIUM|AI)/i,
  );
  if (numericMatch) return numericMatch[0];

  // 2. Prefer quoted phrase
  const quoteMatch = joined.match(/['"‘’“”]([^'"‘’“”]{2,10})['"‘’“”]/);
  if (quoteMatch) return quoteMatch[1];

  // 3. Fallback to the punchiest token on the 2nd line (or last line)
  const targetLine = lines[Math.min(1, lines.length - 1)] || lines[0] || '';
  const tokens = targetLine
    .split(/\s+/)
    .map((t) => t.replace(/[?!.,…]+$/g, ''))
    .filter((t) => t.length >= 2);
  if (tokens.length > 0) {
    return tokens[tokens.length - 1];
  }

  return '';
}

export function deriveShortsThumbnailCopy(
  manifest: Pick<ShortsManifest, 'dayType' | 'episode' | 'title' | 'thumbnail'>,
  titleOverride?: string,
  thumbnailOverride?: ShortsThumbnailConfig | null,
): DerivedShortsThumbnail {
  const theme =
    DAY_TYPE_THEMES[manifest.dayType] || DAY_TYPE_THEMES.FRI_RECOMMEND;
  const activeOverride =
    thumbnailOverride !== undefined ? thumbnailOverride : manifest.thumbnail;

  const hasCustomOverride = Boolean(
    activeOverride &&
    (activeOverride.headline?.trim() ||
      activeOverride.highlightKeyword?.trim() ||
      (Array.isArray(activeOverride.highlights) &&
        activeOverride.highlights.some((h) => h?.keyword?.trim())) ||
      activeOverride.topBadge?.trim() ||
      activeOverride.subCaption?.trim()),
  );

  const rawSourceHeadline = activeOverride?.headline?.trim()
    ? activeOverride.headline.trim()
    : sanitizeThumbnailTitle(titleOverride || manifest.title || '');

  const headlineLines = splitHeadlineLines(rawSourceHeadline, 3, 10);
  const highlightKeyword = pickHighlightKeyword(
    headlineLines,
    activeOverride?.highlightKeyword,
  );

  const customHighlights: ResolvedShortsHighlight[] = Array.isArray(
    activeOverride?.highlights,
  )
    ? activeOverride.highlights
        .filter((h) => Boolean(h?.keyword?.trim()))
        .slice(0, 4)
        .map((h) => {
          const color = (h.color || 'yellow') as ShortsHighlightColorPreset;
          return {
            keyword: h.keyword.trim(),
            color,
            hex: resolveHighlightColorHex(color, theme.highlightHex),
          };
        })
    : [];

  const highlights: ResolvedShortsHighlight[] =
    customHighlights.length > 0
      ? customHighlights
      : highlightKeyword
        ? [
            {
              keyword: highlightKeyword,
              color: 'yellow',
              hex: theme.highlightHex,
            },
          ]
        : [];

  const topBadge = activeOverride?.topBadge?.trim() || theme.topBadge;
  const subCaption = activeOverride?.subCaption?.trim() || theme.subCaption;

  return {
    topBadge,
    headlineLines,
    highlightKeyword: highlights[0]?.keyword || highlightKeyword,
    highlights,
    subCaption,
    theme,
    isCustomOverride: hasCustomOverride,
  };
}
