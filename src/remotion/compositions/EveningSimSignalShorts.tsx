import React from 'react';
import {
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from '../primitives';
import type { ShortsManifest } from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';

function getBallBg(num: number): string {
  if (num <= 10) return 'linear-gradient(135deg, #facc15, #eab308)';
  if (num <= 20) return 'linear-gradient(135deg, #60a5fa, #2563eb)';
  if (num <= 30) return 'linear-gradient(135deg, #f87171, #dc2626)';
  if (num <= 40) return 'linear-gradient(135deg, #94a3b8, #475569)';
  return 'linear-gradient(135deg, #4ade80, #16a34a)';
}

export const EveningSimSignalShorts: React.FC<{ manifest: ShortsManifest }> = ({
  manifest,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeScene =
    manifest.scenes.find(
      (s) => frame >= s.startFrame && frame < s.startFrame + s.durationInFrames,
    ) || manifest.scenes[manifest.scenes.length - 1];

  const sceneFrame = Math.max(0, frame - (activeScene?.startFrame || 0));
  const phase = String(activeScene?.visualData?.phase || '');
  const data = manifest.eveningSimSignal;
  const isAiSignal =
    data?.variant === 'AI_SIGNAL' || manifest.dayType === 'THU_EVENING_SIGNAL';

  const pop = spring({
    frame: sceneFrame,
    fps,
    durationInFrames: 18,
  });

  if (phase === 'OUTRO' || activeScene?.type === 'OUTRO') {
    return (
      <Sequence
        from={activeScene.startFrame}
        durationInFrames={activeScene.durationInFrames}
      >
        <HacttoPromoOutro subtitle={activeScene.subtitle} />
      </Sequence>
    );
  }

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        background: isAiSignal
          ? 'linear-gradient(180deg, #4c0519 0%, #0f172a 55%, #020617 100%)'
          : 'linear-gradient(180deg, #2e1065 0%, #0f172a 55%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '96px 64px 120px',
        color: '#f8fafc',
        fontFamily: "'Pretendard', sans-serif",
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            padding: '12px 26px',
            borderRadius: 999,
            background: isAiSignal
              ? 'rgba(244, 63, 94, 0.22)'
              : 'rgba(168, 85, 247, 0.22)',
            border: `2px solid ${isAiSignal ? '#fb7185' : '#c084fc'}`,
            color: isAiSignal ? '#fda4af' : '#e9d5ff',
            fontSize: 28,
            fontWeight: 900,
          }}
        >
          {isAiSignal
            ? '목 18:00 · AI 알고리즘 MVP & 예고'
            : '화 18:00 · 극한 조합 백테스트'}
        </span>
        <span style={{ fontSize: 30, fontWeight: 800, color: '#facc15' }}>
          제 {manifest.episode}회
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 32,
          transform: `scale(${interpolate(pop, [0, 1], [0.94, 1])})`,
        }}
      >
        {isAiSignal && data?.aiSignal ? (
          <>
            <div
              style={{
                padding: 40,
                borderRadius: 34,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '2px solid rgba(251, 113, 133, 0.55)',
              }}
            >
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#fda4af',
                  marginBottom: 14,
                }}
              >
                직전 제 {data.aiSignal.prevEpisode}회 AI MVP
              </div>
              <div
                style={{
                  fontSize: 52,
                  fontWeight: 900,
                  color: '#ffffff',
                  marginBottom: 28,
                }}
              >
                {data.aiSignal.mvpAlgorithmName}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                {data.aiSignal.mvpNumbers.map((num) => {
                  const isHit = data.aiSignal!.matchedNumbers.includes(num);
                  return (
                    <div
                      key={num}
                      style={{
                        width: 118,
                        height: 118,
                        borderRadius: '50%',
                        background: getBallBg(num),
                        border: isHit ? '6px solid #facc15' : 'none',
                        boxShadow: isHit
                          ? '0 0 28px rgba(250,204,21,0.7)'
                          : 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 44,
                        fontWeight: 900,
                        color: '#0f172a',
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: 40,
                borderRadius: 34,
                background:
                  'linear-gradient(135deg, rgba(250,204,21,0.18), rgba(15,23,42,0.92))',
                border: '3px solid #facc15',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: '#facc15',
                  marginBottom: 14,
                }}
              >
                내일 금요일 편성 예고
              </div>
              <div
                style={{
                  fontSize: 42,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.35,
                }}
              >
                07:00 AI 5조합 공개
                <br />
                18:00 게임 E PREMIUM 해부
              </div>
            </div>
          </>
        ) : data?.backtest ? (
          <>
            <div
              style={{
                padding: 40,
                borderRadius: 34,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '2px solid rgba(192, 132, 252, 0.5)',
              }}
            >
              <div
                style={{
                  fontSize: 44,
                  fontWeight: 900,
                  lineHeight: 1.3,
                  marginBottom: 28,
                }}
              >
                {data.backtest.title}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                {data.backtest.numbers.map((num) => (
                  <div
                    key={num}
                    style={{
                      width: 118,
                      height: 118,
                      borderRadius: '50%',
                      background: getBallBg(num),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 44,
                      fontWeight: 900,
                      color: '#0f172a',
                    }}
                  >
                    {num}
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: 40,
                borderRadius: 34,
                background: 'rgba(15, 23, 42, 0.9)',
                border: '3px solid #facc15',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 16,
                textAlign: 'center',
              }}
            >
              {[
                ['1등', data.backtest.win1],
                ['2등', data.backtest.win2],
                ['3등', data.backtest.win3],
                ['4등', data.backtest.win4],
                ['5등', data.backtest.win5],
                ['총 당첨', data.backtest.totalWins],
              ].map(([label, count]) => (
                <div
                  key={String(label)}
                  style={{
                    padding: '18px 12px',
                    borderRadius: 20,
                    background: 'rgba(30, 41, 59, 0.8)',
                  }}
                >
                  <div
                    style={{ fontSize: 26, fontWeight: 700, color: '#94a3b8' }}
                  >
                    {label}
                  </div>
                  <div
                    style={{ fontSize: 44, fontWeight: 900, color: '#facc15' }}
                  >
                    {count}회
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div
        style={{
          padding: '28px 34px',
          borderRadius: 28,
          background: 'rgba(2, 6, 23, 0.88)',
          border: '2px solid rgba(250, 204, 21, 0.5)',
          fontSize: 36,
          fontWeight: 800,
          lineHeight: 1.4,
          textAlign: 'center',
          color: '#fef08a',
        }}
      >
        {activeScene?.subtitle || manifest.title}
      </div>
    </div>
  );
};
