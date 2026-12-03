import type { LotteryBallStat } from '../types';
import { KOREA_LOTTO_QUESTIONS } from './quizThemes/koreaLottoQuestions';
import { WORLD_HISTORY_QUESTIONS } from './quizThemes/worldHistoryQuestions';
import { SCIENCE_MATH_QUESTIONS } from './quizThemes/scienceMathQuestions';
import { NUMBER_LORE_QUESTIONS } from './quizThemes/numberLoreQuestions';

export type QuizQuestionType = 'MULTIPLE_CHOICE' | 'FILL_BLANK';
export type QuizCategory =
  | 'KOREA_LOTTO'
  | 'WORLD_HISTORY'
  | 'SCIENCE_MATH'
  | 'NUMBER_LORE';

export type QuizTheme = 'ALL' | QuizCategory;

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  category: QuizCategory;
  categoryLabel: string;
  difficulty: '쉬움' | '보통' | '매니아';
  question: string;
  options: string[];
  answer: string;
  acceptedAnswers?: string[];
  funFactTitle: string;
  explanation: string;
}

export interface QuizThemeMeta {
  id: QuizTheme;
  label: string;
  shortLabel: string;
  description: string;
  badgeText: string;
  count: number;
}

const QUIZ_SEEN_STORAGE_KEY = 'hactto_minigame_quiz_seen_v1';

/**
 * 4대 테마별 각 205문항 (합산 820문항) 초대형 로또·숫자 지식 퀴즈 풀
 */
export const LOTTO_TRIVIA_QUESTIONS: QuizQuestion[] = [
  ...KOREA_LOTTO_QUESTIONS,
  ...WORLD_HISTORY_QUESTIONS,
  ...SCIENCE_MATH_QUESTIONS,
  ...NUMBER_LORE_QUESTIONS,
];

const THEME_QUESTION_MAP: Record<QuizCategory, QuizQuestion[]> = {
  KOREA_LOTTO: KOREA_LOTTO_QUESTIONS,
  WORLD_HISTORY: WORLD_HISTORY_QUESTIONS,
  SCIENCE_MATH: SCIENCE_MATH_QUESTIONS,
  NUMBER_LORE: NUMBER_LORE_QUESTIONS,
};

export const QUIZ_THEMES: QuizThemeMeta[] = [
  {
    id: 'ALL',
    label: '전체 랜덤',
    shortLabel: '전체',
    description:
      '한국·세계 로또 역사부터 추첨 과학, 숫자의 신비까지 전 영역 통합 출제',
    badgeText: `${LOTTO_TRIVIA_QUESTIONS.length}+문항`,
    count: LOTTO_TRIVIA_QUESTIONS.length,
  },
  {
    id: 'KOREA_LOTTO',
    label: '한국 로또 6/45',
    shortLabel: '한국 로또',
    description:
      '대한민국 복권 역사와 역대 진기록, 세금·수령 규정 및 복권기금 상식',
    badgeText: `${KOREA_LOTTO_QUESTIONS.length}문항`,
    count: KOREA_LOTTO_QUESTIONS.length,
  },
  {
    id: 'WORLD_HISTORY',
    label: '세계·역사 로또',
    shortLabel: '세계·역사',
    description:
      '고대 로마·제노바 로또 기원부터 파워볼·엘 고르도·세계 기네스 실화',
    badgeText: `${WORLD_HISTORY_QUESTIONS.length}문항`,
    count: WORLD_HISTORY_QUESTIONS.length,
  },
  {
    id: 'SCIENCE_MATH',
    label: '추첨 과학·확률',
    shortLabel: '과학·확률',
    description:
      '비너스 추첨기 유체역학, 로또 볼 물리 사양, 조합론과 통계 법칙',
    badgeText: `${SCIENCE_MATH_QUESTIONS.length}+문항`,
    count: SCIENCE_MATH_QUESTIONS.length,
  },
  {
    id: 'NUMBER_LORE',
    label: '숫자의 유래와 신비',
    shortLabel: '숫자의 신비',
    description:
      '숫자 0의 탄생(순야→Zero), 고대 기수법, 황금비·완전수·동서양 수 문화',
    badgeText: `${NUMBER_LORE_QUESTIONS.length}문항`,
    count: NUMBER_LORE_QUESTIONS.length,
  },
];

function loadSeenIds(): string[] {
  try {
    const raw = localStorage.getItem(QUIZ_SEEN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (id): id is string =>
            typeof id === 'string' && !id.startsWith('dyn-'),
        );
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveSeenIds(ids: string[]): void {
  try {
    const uniqueStaticIds = Array.from(
      new Set(ids.filter((id) => !id.startsWith('dyn-'))),
    );
    localStorage.setItem(
      QUIZ_SEEN_STORAGE_KEY,
      JSON.stringify(uniqueStaticIds),
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * 플레이어가 실제로 문제에 정답을 제출했을 때만 seenIds에 기록 (Commit-on-Answer)
 * - 인게임 테마 전환 시 풀지 않은 문항이 seenIds로 증발하는 현상 원천 차단
 * - 동적 통계 문항(dyn-*)은 정적 풀 카운트를 왜곡하지 않도록 제외
 */
export function markQuizQuestionSeen(questionId: string): void {
  if (!questionId || questionId.startsWith('dyn-')) return;
  const current = loadSeenIds();
  if (!current.includes(questionId)) {
    current.push(questionId);
    saveSeenIds(current);
  }
}

/**
 * 실시간 역대 로또 볼 통계를 바탕으로 동적 통계 퀴즈 생성
 * - 가드레일 3 반영: 신규 카테고리(KOREA_LOTTO / SCIENCE_MATH)에 정식 매핑
 */
export function buildDynamicStatsQuestions(
  ballStatsList?: LotteryBallStat[],
): QuizQuestion[] {
  if (!ballStatsList || ballStatsList.length < 45) return [];

  const sortedByCount = [...ballStatsList].sort(
    (a, b) => b.totalCount - a.totalCount,
  );
  const topBall = sortedByCount[0];
  const secondBall = sortedByCount[1];
  const midBall = sortedByCount[22];
  const lowBall = sortedByCount[sortedByCount.length - 1];

  if (!topBall || !lowBall || !secondBall || !midBall) return [];

  const dynamicPool: QuizQuestion[] = [
    {
      id: `dyn-top-${topBall.ball}-${topBall.totalCount}`,
      type: 'MULTIPLE_CHOICE',
      category: 'KOREA_LOTTO',
      categoryLabel: 'Hactto 실시간 통계',
      difficulty: '보통',
      question: `Hactto 역대 당첨번호 실시간 통계 기준, 다음 4개의 번호 중 지금까지 가장 많이 출현(총 ${topBall.totalCount}회)한 최다 출현 번호는 몇 번일까요?`,
      options: [
        `${topBall.ball}번`,
        `${lowBall.ball}번`,
        `${midBall.ball}번`,
        `${sortedByCount[35]?.ball ?? 9}번`,
      ].sort((a, b) => a.localeCompare(b, 'ko')),
      answer: `${topBall.ball}번`,
      funFactTitle: `역대 최다 출현 1위 볼은 바로 ${topBall.ball}번 (${topBall.totalCount}회 출현)!`,
      explanation: `누적 통계에서 ${topBall.ball}번 볼이 총 ${topBall.totalCount}회 출현하여 1위를 기록 중이며, 그 뒤를 ${secondBall.ball}번(${secondBall.totalCount}회)이 잇고 있습니다.`,
    },
    {
      id: `dyn-low-${lowBall.ball}-${lowBall.totalCount}`,
      type: 'MULTIPLE_CHOICE',
      category: 'SCIENCE_MATH',
      categoryLabel: 'Hactto 실시간 통계',
      difficulty: '보통',
      question: `Hactto 역대 당첨번호 실시간 통계 기준, 다음 중 지금까지 출현 횟수가 가장 적은(총 ${lowBall.totalCount}회) 번호는 몇 번일까요?`,
      options: [
        `${lowBall.ball}번`,
        `${topBall.ball}번`,
        `${secondBall.ball}번`,
        `${sortedByCount[5]?.ball ?? 27}번`,
      ].sort((a, b) => a.localeCompare(b, 'ko')),
      answer: `${lowBall.ball}번`,
      funFactTitle: `역대 최소 출현 볼은 ${lowBall.ball}번 (${lowBall.totalCount}회 출현)!`,
      explanation: `1위인 ${topBall.ball}번(${topBall.totalCount}회)과 최소 출현인 ${lowBall.ball}번(${lowBall.totalCount}회)은 ${topBall.totalCount - lowBall.totalCount}회의 차이를 보이지만, 큰 수의 법칙에 따라 장기적으로는 격차가 좁혀지는 경향이 있습니다.`,
    },
  ];

  return dynamicPool;
}

function shuffleQuestionOptions(question: QuizQuestion): QuizQuestion {
  const options = question.options || [];
  if (options.length < 2) {
    return question;
  }
  // O/X 퀴즈는 관례상 O, X 순서 유지
  if (options.length === 2 && options.includes('O') && options.includes('X')) {
    return question;
  }
  const reordered = [...options];
  for (let i = reordered.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
  }
  return {
    ...question,
    options: reordered,
  };
}

/**
 * 테마 필터링 및 부분 리셋(Partial Theme Reset)을 지원하는 비복원 셔플 큐(Deck Shuffle)
 * - recentExcludeIds: 부분 리셋 직후 직전 세트 문제가 곧바로 재출제되는 경계 조건 차단
 */
export function drawQuizSet(
  count: number = 3,
  ballStatsList?: LotteryBallStat[],
  theme: QuizTheme = 'ALL',
  recentExcludeIds: string[] = [],
): QuizQuestion[] {
  let seenIds = loadSeenIds();

  const staticThemePool: QuizQuestion[] =
    theme === 'ALL' ? LOTTO_TRIVIA_QUESTIONS : THEME_QUESTION_MAP[theme];

  const dynamicQuestions = buildDynamicStatsQuestions(ballStatsList).filter(
    (q) => theme === 'ALL' || q.category === theme,
  );

  const seenSet = new Set(seenIds);
  const recentExcludeSet = new Set(recentExcludeIds);

  let unseenStaticPool = staticThemePool.filter(
    (q) => !seenSet.has(q.id) && !recentExcludeSet.has(q.id),
  );

  // 선택된 테마의 미출제 정적 문항이 count보다 적으면 해당 테마의 seenIds만 부분 초기화
  if (unseenStaticPool.length < count) {
    const currentThemeIdSet = new Set(staticThemePool.map((q) => q.id));
    seenIds = seenIds.filter((id) => !currentThemeIdSet.has(id));
    saveSeenIds(seenIds);

    unseenStaticPool = staticThemePool.filter(
      (q) => !recentExcludeSet.has(q.id),
    );
    if (unseenStaticPool.length < count) {
      unseenStaticPool = [...staticThemePool];
    }
  }

  const candidatePool = [
    ...unseenStaticPool,
    ...dynamicQuestions.filter((q) => !recentExcludeSet.has(q.id)),
  ];

  // Fisher-Yates 셔플
  const shuffled = [...candidatePool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, count).map(shuffleQuestionOptions);
}
