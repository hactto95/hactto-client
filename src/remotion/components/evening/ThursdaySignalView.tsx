import React from 'react';
import { interpolate, spring, useVideoConfig } from '../../primitives';
import type { ShortsEveningSimSignalPayload } from '../../types/shorts-manifest.types';
import { ShortsLottoBall } from '../ShortsLottoBall';

type AiSignalData = NonNullable<ShortsEveningSimSignalPayload['aiSignal']>;

export const ThursdaySignalView: React.FC<{
  aiSignal: AiSignalData;
  phase: string;
  sceneFrame: number;
}> = ({ aiSignal, phase, sceneFrame }) => {
  const { fps } = useVideoConfig();
  const cardPop = spring({ frame: sceneFrame, fps, durationInFrames: 14 });
  const matchedSet = new Set(aiSignal.matchedNumbers || []);

  if (phase === 'SIGNAL_MVP') {
    return (
      <>
        {/* Previous Draw Winning Strip */}
        <div
          style={{
            padding: '24px 28px',
            borderRadius: 28,
            background: 'rgba(15, 23, 42, 0.86)',
            border: '2px solid rgba(148, 163, 184, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 800, color: '#cbd5e1' }}>
            직전 제 {aiSignal.prevEpisode}회 실제 1등 당첨번호
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            {aiSignal.prevWinningNumbers.map((num) => (
              <ShortsLottoBall key={num} number={num} size={86} />
            ))}
            <span style={{ fontSize: 34, fontWeight: 900, color: '#94a3b8' }}>
              +
            </span>
            <ShortsLottoBall
              number={aiSignal.prevBonusNumber}
              size={86}
              isBonus
            />
          </div>
        </div>

        {/* MVP Algorithm Spotlight */}
        <div
          style={{
            padding: '38px 32px',
            borderRadius: 36,
            background:
              'linear-gradient(145deg, rgba(244,63,94,0.22) 0%, rgba(15,23,42,0.94) 100%)',
            border: '3px solid #fb7185',
            boxShadow: '0 22px 54px rgba(244, 63, 94, 0.24)',
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            transform: `scale(${interpolate(cardPop, [0, 1], [0.94, 1])})`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#fda4af' }}>
                직전 회차 AI 알고리즘 MVP
              </div>
              <div style={{ fontSize: 48, fontWeight: 900, color: '#ffffff' }}>
                {aiSignal.mvpAlgorithmName}
              </div>
            </div>
            <span
              style={{
                padding: '12px 24px',
                borderRadius: 999,
                background: 'rgba(250, 204, 21, 0.22)',
                border: '2.5px solid #facc15',
                color: '#fef08a',
                fontSize: 30,
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              {aiSignal.matchCount}개 적중
              {aiSignal.bonusMatched ? ' +보너스' : ''}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            {aiSignal.mvpNumbers.map((num, idx) => {
              const isHit = matchedSet.has(num);
              return (
                <ShortsLottoBall
                  key={num}
                  number={num}
                  size={114}
                  animatePop
                  delay={idx * 3}
                  popDuration={12}
                  isHit={isHit}
                  dimmed={!isHit && matchedSet.size > 0}
                />
              );
            })}
          </div>
        </div>
      </>
    );
  }

  if (phase === 'SIGNAL_TEASER') {
    return (
      <>
        <div
          style={{
            padding: '26px 30px',
            borderRadius: 28,
            background: 'rgba(15, 23, 42, 0.86)',
            border: '2px solid rgba(251, 113, 133, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 900, color: '#fda4af' }}>
            MVP · {aiSignal.mvpAlgorithmName}
          </span>
          <span style={{ fontSize: 28, fontWeight: 900, color: '#facc15' }}>
            제 {aiSignal.targetEpisode}회 시그널
          </span>
        </div>

        <div
          style={{
            padding: '48px 38px',
            borderRadius: 36,
            background:
              'linear-gradient(145deg, rgba(250,204,21,0.18) 0%, rgba(15,23,42,0.94) 100%)',
            border: '3px solid #facc15',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            transform: `scale(${interpolate(cardPop, [0, 1], [0.92, 1])})`,
          }}
        >
          <div
            style={{
              fontSize: 28,
              fontWeight: 900,
              color: '#facc15',
              letterSpacing: '0.06em',
            }}
          >
            AI PATTERN TEASER
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1.38,
              wordBreak: 'keep-all',
            }}
          >
            {aiSignal.nextPatternTeaser}
          </div>
        </div>
      </>
    );
  }

  // SIGNAL_FRIDAY_PREVIEW
  const card1Scale = spring({
    frame: sceneFrame,
    fps,
    delay: 2,
    durationInFrames: 12,
  });
  const card2Scale = spring({
    frame: sceneFrame,
    fps,
    delay: 10,
    durationInFrames: 12,
  });

  return (
    <>
      <div
        style={{
          textAlign: 'center',
          fontSize: 46,
          fontWeight: 900,
          color: '#ffffff',
          marginBottom: 6,
        }}
      >
        내일 <span style={{ color: '#facc15' }}>금요일 편성 예고</span>
      </div>

      <div
        style={{
          padding: '36px 34px',
          borderRadius: 32,
          background:
            'linear-gradient(135deg, rgba(56,189,248,0.22), rgba(15,23,42,0.94))',
          border: '3px solid #38bdf8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          transform: `scale(${card1Scale})`,
        }}
      >
        <div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#7dd3fc' }}>
            금요일 07:00 출근길
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#ffffff',
              marginTop: 6,
            }}
          >
            AI 알고리즘 5조합 공개
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 700,
              color: '#cbd5e1',
              marginTop: 6,
            }}
          >
            게임 A~D STANDARD + 게임 E PREMIUM
          </div>
        </div>
        <span
          style={{
            padding: '14px 24px',
            borderRadius: 999,
            background: '#38bdf8',
            color: '#0f172a',
            fontSize: 28,
            fontWeight: 900,
            whiteSpace: 'nowrap',
          }}
        >
          07:00
        </span>
      </div>

      <div
        style={{
          padding: '36px 34px',
          borderRadius: 32,
          background:
            'linear-gradient(135deg, rgba(250,204,21,0.24), rgba(15,23,42,0.94))',
          border: '3px solid #facc15',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          transform: `scale(${card2Scale})`,
        }}
      >
        <div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#fde047' }}>
            금요일 18:00 퇴근길
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: '#ffffff',
              marginTop: 6,
            }}
          >
            게임 E PREMIUM 심층 해부
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 700,
              color: '#e2e8f0',
              marginTop: 6,
            }}
          >
            7×7 용지 기하학 · 동반출현 · 역대 백테스트
          </div>
        </div>
        <span
          style={{
            padding: '14px 24px',
            borderRadius: 999,
            background: '#facc15',
            color: '#0f172a',
            fontSize: 28,
            fontWeight: 900,
            whiteSpace: 'nowrap',
          }}
        >
          18:00
        </span>
      </div>
    </>
  );
};
