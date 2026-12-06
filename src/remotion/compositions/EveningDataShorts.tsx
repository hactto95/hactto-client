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

export const EveningDataShorts: React.FC<{ manifest: ShortsManifest }> = ({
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
  const data = manifest.eveningData;
  const isFactcheck =
    data?.variant === 'FACTCHECK' ||
    manifest.dayType === 'WED_EVENING_FACTCHECK';

  const cardPop = spring({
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
        background: isFactcheck
          ? 'linear-gradient(180deg, #042f2e 0%, #0f172a 55%, #020617 100%)'
          : 'linear-gradient(180deg, #082f49 0%, #0f172a 55%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '96px 64px 120px',
        color: '#f8fafc',
        fontFamily: "'Pretendard', sans-serif",
        boxSizing: 'border-box',
      }}
    >
      {/* Header Badge */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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
              background: isFactcheck
                ? 'rgba(16, 185, 129, 0.2)'
                : 'rgba(56, 189, 248, 0.2)',
              border: `2px solid ${isFactcheck ? '#34d399' : '#38bdf8'}`,
              color: isFactcheck ? '#6ee7b7' : '#7dd3fc',
              fontSize: 28,
              fontWeight: 900,
            }}
          >
            {isFactcheck
              ? '수 18:00 · 로또 속설 팩트체크'
              : '월 18:00 · 주간 번호 시그널'}
          </span>
          <span style={{ fontSize: 30, fontWeight: 800, color: '#facc15' }}>
            제 {manifest.episode}회
          </span>
        </div>
      </div>

      {/* Center Content */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 32,
          transform: `scale(${interpolate(cardPop, [0, 1], [0.94, 1])})`,
        }}
      >
        {isFactcheck && data?.factcheck ? (
          <>
            <div
              style={{
                padding: 44,
                borderRadius: 36,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '2px solid rgba(52, 211, 153, 0.45)',
              }}
            >
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#34d399',
                  marginBottom: 16,
                }}
              >
                MYTH CHECK
              </div>
              <div style={{ fontSize: 50, fontWeight: 900, lineHeight: 1.3 }}>
                {data.factcheck.mythTitle}
              </div>
            </div>

            {phase !== 'FACTCHECK_QUESTION' && (
              <div
                style={{
                  padding: 48,
                  borderRadius: 36,
                  background:
                    data.factcheck.verdict === 'O'
                      ? 'linear-gradient(135deg, rgba(16,185,129,0.28), rgba(15,23,42,0.95))'
                      : data.factcheck.verdict === 'X'
                        ? 'linear-gradient(135deg, rgba(239,68,68,0.28), rgba(15,23,42,0.95))'
                        : 'linear-gradient(135deg, rgba(245,158,11,0.28), rgba(15,23,42,0.95))',
                  border: '3px solid #facc15',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontSize: 88,
                    fontWeight: 900,
                    color: '#facc15',
                    marginBottom: 12,
                  }}
                >
                  {data.factcheck.verdictLabel}
                </div>
                <div
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    color: '#ffffff',
                    marginBottom: 16,
                  }}
                >
                  {data.factcheck.actualPercent}%
                </div>
                <div
                  style={{ fontSize: 32, fontWeight: 700, color: '#cbd5e1' }}
                >
                  {data.factcheck.evidenceSummary}
                </div>
              </div>
            )}
          </>
        ) : data?.trend ? (
          <>
            <div
              style={{
                padding: 36,
                borderRadius: 32,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '2px solid rgba(251, 113, 133, 0.5)',
              }}
            >
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: '#fb7185',
                  marginBottom: 24,
                }}
              >
                최근 {data.trend.recentWindow}회 HOT TOP 5
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                {data.trend.hotTop5.map((item) => (
                  <div
                    key={item.number}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 12,
                      flex: 1,
                    }}
                  >
                    <div
                      style={{
                        width: 112,
                        height: 112,
                        borderRadius: '50%',
                        background: getBallBg(item.number),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 46,
                        fontWeight: 900,
                        color: '#0f172a',
                      }}
                    >
                      {item.number}
                    </div>
                    <span
                      style={{
                        fontSize: 28,
                        fontWeight: 800,
                        color: '#fda4af',
                      }}
                    >
                      {item.count}회
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: 36,
                borderRadius: 32,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '2px solid rgba(56, 189, 248, 0.5)',
              }}
            >
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  color: '#38bdf8',
                  marginBottom: 22,
                }}
              >
                최장기 미출현 COLD TOP 5
              </div>
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                {data.trend.coldTop5.map((item) => (
                  <div
                    key={item.number}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 22px',
                      borderRadius: 18,
                      background: 'rgba(30, 41, 59, 0.75)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 36,
                        fontWeight: 900,
                        color: '#ffffff',
                      }}
                    >
                      {item.number}번
                    </span>
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 800,
                        color: '#7dd3fc',
                      }}
                    >
                      {item.droughtRounds}회 연속 미출현
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Bottom Subtitle Bar */}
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
