import React from 'react';
import { interpolate, spring, useVideoConfig } from '../../primitives';
import type { ShortsEveningSimSignalPayload } from '../../types/shorts-manifest.types';
import { ShortsLottoBall } from '../ShortsLottoBall';

type BacktestData = NonNullable<ShortsEveningSimSignalPayload['backtest']>;

export const TuesdayBacktestView: React.FC<{
  backtest: BacktestData;
  phase: string;
  sceneFrame: number;
}> = ({ backtest, phase, sceneFrame }) => {
  const { fps } = useVideoConfig();
  const cardPop = spring({ frame: sceneFrame, fps, durationInFrames: 14 });
  const countProgress = interpolate(sceneFrame, [4, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (phase === 'BACKTEST_HOOK') {
    return (
      <>
        <div
          style={{
            padding: '44px 36px',
            borderRadius: 36,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '3px solid rgba(192, 132, 252, 0.65)',
            boxShadow: '0 22px 54px rgba(168, 85, 247, 0.22)',
            textAlign: 'center',
            transform: `scale(${interpolate(cardPop, [0, 1], [0.92, 1])})`,
          }}
        >
          <div
            style={{
              fontSize: 26,
              fontWeight: 900,
              color: '#d8b4fe',
              letterSpacing: '0.08em',
              marginBottom: 16,
            }}
          >
            EXTREME COMBO BACKTEST
          </div>
          <div
            style={{
              fontSize: 50,
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1.28,
              wordBreak: 'keep-all',
              marginBottom: 18,
            }}
          >
            {backtest.title}
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: '#e9d5ff',
              lineHeight: 1.4,
              wordBreak: 'keep-all',
            }}
          >
            {backtest.hookQuestion}
          </div>
        </div>

        <div
          style={{
            padding: '34px 28px',
            borderRadius: 32,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(250, 204, 21, 0.55)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 22,
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 800, color: '#facc15' }}>
            역대 {backtest.totalEpisodesTested.toLocaleString()}회 전체 대입
            조합
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 16,
            }}
          >
            {backtest.numbers.map((num, idx) => (
              <ShortsLottoBall
                key={num}
                number={num}
                size={114}
                animatePop
                delay={idx * 3}
                popDuration={12}
              />
            ))}
          </div>
        </div>
      </>
    );
  }

  const statItems: Array<{
    label: string;
    count: number;
    highlight?: boolean;
  }> = [
    { label: '1등', count: backtest.win1, highlight: backtest.win1 > 0 },
    { label: '2등', count: backtest.win2, highlight: backtest.win2 > 0 },
    { label: '3등', count: backtest.win3, highlight: backtest.win3 > 0 },
    { label: '4등', count: backtest.win4, highlight: backtest.win4 > 0 },
    { label: '5등', count: backtest.win5, highlight: backtest.win5 > 0 },
    { label: '총 당첨', count: backtest.totalWins, highlight: true },
  ];

  return (
    <>
      {/* Compact Combo Strip */}
      <div
        style={{
          padding: '24px 28px',
          borderRadius: 28,
          background: 'rgba(15, 23, 42, 0.88)',
          border: '2px solid rgba(192, 132, 252, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 30, fontWeight: 900, color: '#ffffff' }}>
            {backtest.title}
          </span>
          <span style={{ fontSize: 24, fontWeight: 800, color: '#d8b4fe' }}>
            {backtest.totalEpisodesTested.toLocaleString()}회 검증
          </span>
        </div>
        <div
          style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}
        >
          {backtest.numbers.map((num) => (
            <ShortsLottoBall key={num} number={num} size={108} />
          ))}
        </div>
      </div>

      {/* Win Grid with Count-up */}
      <div
        style={{
          padding: '32px 28px',
          borderRadius: 34,
          background: 'rgba(15, 23, 42, 0.92)',
          border: '3px solid #facc15',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 16,
          textAlign: 'center',
        }}
      >
        {statItems.map((item, idx) => {
          const tileScale = spring({
            frame: sceneFrame,
            fps,
            delay: idx * 2,
            durationInFrames: 12,
          });
          const displayed =
            phase === 'BACKTEST_RESULT'
              ? Math.round(item.count * countProgress)
              : item.count;

          return (
            <div
              key={item.label}
              style={{
                padding: '22px 12px',
                borderRadius: 22,
                background: item.highlight
                  ? 'linear-gradient(145deg, rgba(250,204,21,0.22), rgba(30,41,59,0.92))'
                  : 'rgba(30, 41, 59, 0.78)',
                border: item.highlight
                  ? '2px solid rgba(250, 204, 21, 0.75)'
                  : '1.5px solid rgba(148, 163, 184, 0.2)',
                transform: `scale(${tileScale})`,
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: '#cbd5e1' }}>
                {item.label}
              </div>
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 900,
                  color: item.highlight ? '#facc15' : '#94a3b8',
                  marginTop: 6,
                }}
              >
                {displayed}회
              </div>
            </div>
          );
        })}
      </div>

      {phase === 'BACKTEST_CTA' && (
        <div
          style={{
            padding: '30px 34px',
            borderRadius: 30,
            background:
              'linear-gradient(135deg, rgba(168,85,247,0.28) 0%, rgba(15,23,42,0.94) 100%)',
            border: '2.5px solid #c084fc',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            textAlign: 'center',
            transform: `scale(${interpolate(cardPop, [0, 1], [0.94, 1])})`,
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 900, color: '#facc15' }}>
            최고 성적 {backtest.bestRankLabel} · 당첨률{' '}
            {backtest.winRatePercent}%
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.38,
              wordBreak: 'keep-all',
            }}
          >
            {backtest.summaryLine}
          </div>
        </div>
      )}
    </>
  );
};
