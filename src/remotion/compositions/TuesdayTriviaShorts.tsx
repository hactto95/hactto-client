import React from 'react';
import {
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from '../primitives';
import {
  isTriviaDayType,
  type ShortsManifest,
  type ShortsSceneManifest,
  type TriviaShortsDayType,
} from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';

interface TriviaVisualThemeTokens {
  backgroundGradient: string;
  categoryBadgeBg: string;
  categoryBadgeBorder: string;
  categoryBadgeText: string;
  defaultCategoryLabel: string;
  episodeBadgeBg: string;
  episodeBadgeBorder: string;
  episodeBadgeText: string;
  episodeSeriesTitle: string;
  phaseAccentColor: string;
  IdleBadgeBg: string;
  IdleBadgeBorder: string;
  IdleBadgeText: string;
  progressBarIdle: string;
  answerCardGradient: string;
  answerCardBorder: string;
  answerCardTextColor: string;
  answerCardShadow: string;
  explanationBgGradient: string;
  explanationBorderColor: string;
  explanationShadow: string;
  explanationTitleColor: string;
  subtitleBorderColor: string;
  blankQuestionBg: string;
  blankQuestionBorder: string;
  blankQuestionText: string;
}

/**
 * 월(국내 로또) · 화(수학·숫자) · 수(해외 로또) · 목(과학·확률) 선언적 비주얼 테마 맵
 */
const TRIVIA_THEME_CONFIG: Record<
  TriviaShortsDayType,
  TriviaVisualThemeTokens
> = {
  MON_TRIVIA: {
    backgroundGradient:
      'linear-gradient(165deg, #0f172a 0%, #1e1b4b 52%, #090d16 100%)',
    categoryBadgeBg: 'rgba(99, 102, 241, 0.25)',
    categoryBadgeBorder: '#818cf8',
    categoryBadgeText: '#e0e7ff',
    defaultCategoryLabel: '국내 로또 상식',
    episodeBadgeBg: 'rgba(250, 204, 21, 0.16)',
    episodeBadgeBorder: '#facc15',
    episodeBadgeText: '#fde047',
    episodeSeriesTitle: 'HACTTO 국내 로또 퀴즈',
    phaseAccentColor: '#38bdf8',
    IdleBadgeBg: 'rgba(56, 189, 248, 0.16)',
    IdleBadgeBorder: 'rgba(56, 189, 248, 0.45)',
    IdleBadgeText: '#bae6fd',
    progressBarIdle: 'rgba(56, 189, 248, 0.4)',
    answerCardGradient: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)',
    answerCardBorder: '4px solid #fef08a',
    answerCardTextColor: '#0f172a',
    answerCardShadow: '0 0 44px rgba(250, 204, 21, 0.55)',
    explanationBgGradient:
      'linear-gradient(145deg, rgba(30,27,75,0.92), rgba(15,23,42,0.95))',
    explanationBorderColor: '#facc15',
    explanationShadow: '0 0 45px rgba(250, 204, 21, 0.22)',
    explanationTitleColor: '#facc15',
    subtitleBorderColor: 'rgba(56, 189, 248, 0.45)',
    blankQuestionBg: 'rgba(99, 102, 241, 0.28)',
    blankQuestionBorder: '2px dashed #a5b4fc',
    blankQuestionText: '#fde047',
  },
  TUE_TRIVIA: {
    backgroundGradient:
      'linear-gradient(165deg, #1e1035 0%, #2e1065 52%, #0c0618 100%)',
    categoryBadgeBg: 'rgba(139, 92, 246, 0.26)',
    categoryBadgeBorder: '#a78bfa',
    categoryBadgeText: '#ede9fe',
    defaultCategoryLabel: '수학·숫자의 신비',
    episodeBadgeBg: 'rgba(245, 158, 11, 0.18)',
    episodeBadgeBorder: '#fbbf24',
    episodeBadgeText: '#fde68a',
    episodeSeriesTitle: 'HACTTO 수학 퀴즈',
    phaseAccentColor: '#c084fc',
    IdleBadgeBg: 'rgba(167, 139, 250, 0.18)',
    IdleBadgeBorder: 'rgba(167, 139, 250, 0.5)',
    IdleBadgeText: '#ddd6fe',
    progressBarIdle: 'rgba(167, 139, 250, 0.45)',
    answerCardGradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
    answerCardBorder: '4px solid #fef3c7',
    answerCardTextColor: '#1e1035',
    answerCardShadow: '0 0 44px rgba(245, 158, 11, 0.55)',
    explanationBgGradient:
      'linear-gradient(145deg, rgba(46,16,101,0.92), rgba(15,23,42,0.95))',
    explanationBorderColor: '#fbbf24',
    explanationShadow: '0 0 45px rgba(245, 158, 11, 0.25)',
    explanationTitleColor: '#fcd34d',
    subtitleBorderColor: 'rgba(167, 139, 250, 0.5)',
    blankQuestionBg: 'rgba(139, 92, 246, 0.28)',
    blankQuestionBorder: '2px dashed #c4b5fd',
    blankQuestionText: '#fde68a',
  },
  WED_TRIVIA: {
    backgroundGradient:
      'linear-gradient(165deg, #0b192c 0%, #172554 52%, #020617 100%)',
    categoryBadgeBg: 'rgba(37, 99, 235, 0.26)',
    categoryBadgeBorder: '#60a5fa',
    categoryBadgeText: '#dbeafe',
    defaultCategoryLabel: '해외·세계 로또 상식',
    episodeBadgeBg: 'rgba(56, 189, 248, 0.18)',
    episodeBadgeBorder: '#38bdf8',
    episodeBadgeText: '#bae6fd',
    episodeSeriesTitle: 'HACTTO 해외 로또 퀴즈',
    phaseAccentColor: '#38bdf8',
    IdleBadgeBg: 'rgba(59, 130, 246, 0.18)',
    IdleBadgeBorder: 'rgba(96, 165, 250, 0.5)',
    IdleBadgeText: '#bfdbfe',
    progressBarIdle: 'rgba(56, 189, 248, 0.45)',
    answerCardGradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
    answerCardBorder: '4px solid #bae6fd',
    answerCardTextColor: '#020617',
    answerCardShadow: '0 0 44px rgba(56, 189, 248, 0.55)',
    explanationBgGradient:
      'linear-gradient(145deg, rgba(23,37,84,0.92), rgba(15,23,42,0.95))',
    explanationBorderColor: '#38bdf8',
    explanationShadow: '0 0 45px rgba(56, 189, 248, 0.25)',
    explanationTitleColor: '#7dd3fc',
    subtitleBorderColor: 'rgba(56, 189, 248, 0.5)',
    blankQuestionBg: 'rgba(37, 99, 235, 0.28)',
    blankQuestionBorder: '2px dashed #93c5fd',
    blankQuestionText: '#bae6fd',
  },
  THU_TRIVIA: {
    backgroundGradient:
      'linear-gradient(165deg, #042f2e 0%, #0f172a 54%, #020617 100%)',
    categoryBadgeBg: 'rgba(16, 185, 129, 0.22)',
    categoryBadgeBorder: '#34d399',
    categoryBadgeText: '#d1fae5',
    defaultCategoryLabel: '추첨 과학·확률',
    episodeBadgeBg: 'rgba(6, 182, 212, 0.18)',
    episodeBadgeBorder: '#22d3ee',
    episodeBadgeText: '#a5f3fc',
    episodeSeriesTitle: 'HACTTO 과학 퀴즈',
    phaseAccentColor: '#34d399',
    IdleBadgeBg: 'rgba(16, 185, 129, 0.18)',
    IdleBadgeBorder: 'rgba(52, 211, 153, 0.5)',
    IdleBadgeText: '#a7f3d0',
    progressBarIdle: 'rgba(52, 211, 153, 0.45)',
    answerCardGradient: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
    answerCardBorder: '4px solid #a7f3d0',
    answerCardTextColor: '#022c22',
    answerCardShadow: '0 0 44px rgba(16, 185, 129, 0.55)',
    explanationBgGradient:
      'linear-gradient(145deg, rgba(6,78,59,0.9), rgba(15,23,42,0.95))',
    explanationBorderColor: '#34d399',
    explanationShadow: '0 0 45px rgba(16, 185, 129, 0.25)',
    explanationTitleColor: '#6ee7b7',
    subtitleBorderColor: 'rgba(52, 211, 153, 0.5)',
    blankQuestionBg: 'rgba(16, 185, 129, 0.26)',
    blankQuestionBorder: '2px dashed #6ee7b7',
    blankQuestionText: '#a7f3d0',
  },
};

/**
 * 가드레일 5: 질문 텍스트 내 빈칸(ㅁ+)을 파싱하여
 * - 문제 출제(QUESTION) 구간에서는 눈에 띄는 하이라이트 빈칸 배지([ ? ])로 표시
 * - 정답 공개(ANSWER/EXPLANATION) 구간에서는 빈칸 자리에 정답([ {answer} ])을 인라인 치환
 */
function renderQuestionWithInlineBlanks(
  questionText: string | undefined,
  phase: string,
  answerText: string | undefined,
  theme: TriviaVisualThemeTokens,
): React.ReactNode {
  const raw = String(questionText || '');
  if (!/ㅁ+/.test(raw)) {
    return raw;
  }

  const parts = raw.split(/(ㅁ+)/g);
  const isRevealed = phase !== 'QUESTION' && Boolean(answerText);

  return parts.map((part, idx) => {
    if (/^ㅁ+$/.test(part)) {
      return (
        <span
          key={`blank-${idx}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px 18px',
            margin: '0 6px',
            borderRadius: 14,
            background: isRevealed
              ? theme.answerCardGradient
              : theme.blankQuestionBg,
            border: isRevealed
              ? theme.answerCardBorder
              : theme.blankQuestionBorder,
            color: isRevealed
              ? theme.answerCardTextColor
              : theme.blankQuestionText,
            fontWeight: 900,
            boxShadow: isRevealed ? theme.answerCardShadow : 'none',
            verticalAlign: 'baseline',
          }}
        >
          {isRevealed ? answerText : ' ? '}
        </span>
      );
    }
    return <React.Fragment key={`txt-${idx}`}>{part}</React.Fragment>;
  });
}

const TriviaSceneView: React.FC<{
  manifest: ShortsManifest;
  scene: ShortsSceneManifest;
}> = ({ manifest, scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const trivia = manifest.trivia;
  const phase = String(scene.visualData?.phase || 'QUESTION');

  const themeKey: TriviaShortsDayType = isTriviaDayType(manifest.dayType)
    ? manifest.dayType
    : 'MON_TRIVIA';
  const theme = TRIVIA_THEME_CONFIG[themeKey];

  const cardScale = spring({ frame, fps, durationInFrames: 16 });

  // 가드레일 2: 성우 나레이션 종료 직후 마지막 90프레임(3.0초 @ 30fps) 구간에서만
  // 정확히 30프레임(1.0초) 간격으로 3 -> 2 -> 1 카운트다운 동작
  const countdownWindowFrames = 90; // 3.0s @ 30fps
  const countdownStartFrame = Math.max(
    0,
    durationInFrames - countdownWindowFrames,
  );
  const isCountingDown = phase === 'QUESTION' && frame >= countdownStartFrame;
  const elapsedCountdownFrames = Math.max(0, frame - countdownStartFrame);
  const countdownRemaining = Math.min(
    3,
    Math.max(1, 3 - Math.floor(elapsedCountdownFrames / 30)),
  );
  const tickBounceScale = isCountingDown
    ? spring({
        frame: elapsedCountdownFrames % 30,
        fps,
        durationInFrames: 10,
      })
    : 1;
  const countdownProgressPct = isCountingDown
    ? Math.min(
        100,
        Math.round((elapsedCountdownFrames / countdownWindowFrames) * 100),
      )
    : 0;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: theme.backgroundGradient,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '100px 64px 96px',
        color: '#ffffff',
        fontFamily:
          '"Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      {/* 상단 헤더 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            padding: '14px 32px',
            borderRadius: 999,
            background: theme.categoryBadgeBg,
            border: `2px solid ${theme.categoryBadgeBorder}`,
            fontSize: 30,
            fontWeight: 800,
            color: theme.categoryBadgeText,
            whiteSpace: 'nowrap',
          }}
        >
          {trivia?.categoryLabel || theme.defaultCategoryLabel}
        </div>
        <div
          style={{
            padding: '14px 30px',
            borderRadius: 999,
            background: theme.episodeBadgeBg,
            border: `2px solid ${theme.episodeBadgeBorder}`,
            fontSize: 28,
            fontWeight: 800,
            color: theme.episodeBadgeText,
            whiteSpace: 'nowrap',
          }}
        >
          {theme.episodeSeriesTitle} #{manifest.episode}
        </div>
      </div>

      {/* 중앙 퀴즈 / 정답 / 해설 카드 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 36,
          transform: `scale(${cardScale})`,
        }}
      >
        {/* 질문 카드 */}
        <div
          style={{
            padding: '48px 44px',
            borderRadius: 40,
            background: 'rgba(30, 41, 59, 0.86)',
            border: '3px solid rgba(148, 163, 184, 0.3)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              marginBottom: 24,
              minHeight: 88,
            }}
          >
            <span
              style={{
                fontSize: 34,
                fontWeight: 900,
                color:
                  phase === 'QUESTION'
                    ? isCountingDown
                      ? '#fb7185'
                      : theme.phaseAccentColor
                    : theme.phaseAccentColor,
              }}
            >
              {phase === 'QUESTION'
                ? isCountingDown
                  ? 'COUNTDOWN · 지금 정답을 골라보세요!'
                  : 'QUIZ · 문제를 잘 들어보세요!'
                : '정답 & 핵심 팩트'}
            </span>

            {phase === 'QUESTION' &&
              (isCountingDown ? (
                <div
                  style={{
                    width: 88,
                    height: 88,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #f43f5e, #e11d48)',
                    border: '3px solid #fecdd3',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 46,
                    fontWeight: 900,
                    color: '#fff',
                    boxShadow: '0 0 32px rgba(244,63,94,0.75)',
                    transform: `scale(${tickBounceScale})`,
                    flexShrink: 0,
                  }}
                >
                  {countdownRemaining}
                </div>
              ) : (
                <div
                  style={{
                    padding: '12px 24px',
                    borderRadius: 999,
                    background: theme.IdleBadgeBg,
                    border: `2px solid ${theme.IdleBadgeBorder}`,
                    fontSize: 24,
                    fontWeight: 800,
                    color: theme.IdleBadgeText,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  문제 출제 중
                </div>
              ))}
          </div>

          <div
            style={{
              fontSize: 46,
              fontWeight: 800,
              lineHeight: 1.45,
              color: '#f8fafc',
              wordBreak: 'keep-all',
            }}
          >
            {renderQuestionWithInlineBlanks(
              trivia?.question,
              phase,
              trivia?.answer,
              theme,
            )}
          </div>

          {/* 3초 카운트다운 진행 바 (나레이션 종료 후 마지막 90프레임에만 활성화) */}
          {phase === 'QUESTION' && (
            <div
              style={{
                width: '100%',
                height: 12,
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.85)',
                marginTop: 28,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${isCountingDown ? 100 - countdownProgressPct : 100}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: isCountingDown
                    ? 'linear-gradient(90deg, #f43f5e 0%, #facc15 100%)'
                    : theme.progressBarIdle,
                }}
              />
            </div>
          )}
        </div>

        {/* 보기 4지선다 또는 해설 박스 */}
        {phase !== 'EXPLANATION' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 24,
            }}
          >
            {(trivia?.options || []).map((opt, idx) => {
              const isAnswer =
                phase === 'ANSWER' &&
                String(opt).trim() === String(trivia?.answer).trim();
              return (
                <div
                  key={`${opt}-${idx}`}
                  style={{
                    padding: '34px 28px',
                    borderRadius: 28,
                    background: isAnswer
                      ? theme.answerCardGradient
                      : 'rgba(15, 23, 42, 0.85)',
                    border: isAnswer
                      ? theme.answerCardBorder
                      : '2px solid rgba(148, 163, 184, 0.35)',
                    color: isAnswer ? theme.answerCardTextColor : '#e2e8f0',
                    fontSize: 38,
                    fontWeight: 900,
                    textAlign: 'center',
                    boxShadow: isAnswer ? theme.answerCardShadow : 'none',
                  }}
                >
                  {idx + 1}. {opt}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              padding: '44px 40px',
              borderRadius: 36,
              background: theme.explanationBgGradient,
              border: `3px solid ${theme.explanationBorderColor}`,
              boxShadow: theme.explanationShadow,
              opacity: interpolate(frame, [0, 12], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: theme.explanationTitleColor,
                marginBottom: 18,
              }}
            >
              {trivia?.funFactTitle}
            </div>
            <div
              style={{
                fontSize: 34,
                fontWeight: 600,
                lineHeight: 1.55,
                color: '#e2e8f0',
                wordBreak: 'keep-all',
              }}
            >
              {trivia?.explanation}
            </div>
          </div>
        )}
      </div>

      {/* 하단 자막 바 */}
      <div
        style={{
          padding: '28px 36px',
          borderRadius: 28,
          background: 'rgba(2, 6, 23, 0.88)',
          border: `2px solid ${theme.subtitleBorderColor}`,
          fontSize: 36,
          fontWeight: 800,
          color: '#f8fafc',
          textAlign: 'center',
          lineHeight: 1.4,
          wordBreak: 'keep-all',
        }}
      >
        {scene.subtitle}
      </div>
    </div>
  );
};

export const TuesdayTriviaShorts: React.FC<{
  manifest: ShortsManifest;
}> = ({ manifest }) => {
  return (
    <div style={{ width: 1080, height: 1920, position: 'relative' }}>
      {manifest.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.startFrame}
          durationInFrames={scene.durationInFrames}
        >
          {scene.type === 'OUTRO' ? (
            <HacttoPromoOutro subtitle={scene.subtitle} />
          ) : (
            <TriviaSceneView manifest={manifest} scene={scene} />
          )}
        </Sequence>
      ))}
    </div>
  );
};
