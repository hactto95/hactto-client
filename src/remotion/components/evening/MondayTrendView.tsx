import React from 'react';
import { interpolate, spring, useVideoConfig } from '../../primitives';
import type { ShortsEveningDataPayload } from '../../types/shorts-manifest.types';
import { ShortsLottoBall } from '../ShortsLottoBall';

type TrendData = NonNullable<ShortsEveningDataPayload['trend']>;

export const MondayTrendView: React.FC<{
  trend: TrendData;
  phase: string;
  sceneFrame: number;
  episode: number;
}> = ({ trend, phase, sceneFrame, episode }) => {
  const { fps } = useVideoConfig();
  const cardPop = spring({ frame: sceneFrame, fps, durationInFrames: 14 });
  const barProgress = interpolate(sceneFrame, [6, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const topHot = trend.hotTop5[0];
  const topCold = trend.coldTop5[0];
  const maxHotCount = Math.max(1, ...trend.hotTop5.map((x) => x.count));
  const maxColdDrought = Math.max(
    1,
    ...trend.coldTop5.map((x) => x.droughtRounds),
  );
  const maxDecadePct = Math.max(
    1,
    ...(trend.decadeSummary || []).map((x) => x.percent),
  );

  if (phase === 'TREND_HOOK') {
    const hotScale = spring({
      frame: sceneFrame,
      fps,
      delay: 4,
      durationInFrames: 14,
    });
    const coldScale = spring({
      frame: sceneFrame,
      fps,
      delay: 10,
      durationInFrames: 14,
    });
    const vsPulse = 1 + 0.06 * Math.sin(sceneFrame * 0.25);

    return (
      <>
        <div
          style={{
            padding: '40px 36px',
            borderRadius: 34,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2.5px solid rgba(56, 189, 248, 0.55)',
            textAlign: 'center',
            transform: `scale(${interpolate(cardPop, [0, 1], [0.92, 1])})`,
          }}
        >
          <div
            style={{
              fontSize: 28,
              fontWeight: 900,
              color: '#38bdf8',
              letterSpacing: '0.08em',
              marginBottom: 14,
            }}
          >
            WEEKLY NUMBER SIGNAL
          </div>
          <div
            style={{
              fontSize: 54,
              fontWeight: 900,
              lineHeight: 1.25,
              color: '#ffffff',
              wordBreak: 'keep-all',
            }}
          >
            제 {episode}회 사기 전
            <br />
            <span style={{ color: '#facc15' }}>HOT vs COLD</span> 핵심 시그널
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: 18,
          }}
        >
          {topHot && (
            <div
              style={{
                padding: '34px 20px',
                borderRadius: 32,
                background:
                  'linear-gradient(155deg, rgba(244,63,94,0.26) 0%, rgba(15,23,42,0.92) 100%)',
                border: '3px solid rgba(251, 113, 133, 0.75)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
                transform: `scale(${hotScale})`,
              }}
            >
              <span style={{ fontSize: 26, fontWeight: 900, color: '#fda4af' }}>
                🔥 최근 {trend.recentWindow}회 HOT 1위
              </span>
              <ShortsLottoBall number={topHot.number} size={136} isHit />
              <span style={{ fontSize: 38, fontWeight: 900, color: '#ffffff' }}>
                {topHot.count}회 출현
              </span>
            </div>
          )}

          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #facc15, #f97316)',
              color: '#0f172a',
              fontSize: 34,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 30px rgba(250, 204, 21, 0.55)',
              transform: `scale(${vsPulse})`,
            }}
          >
            VS
          </div>

          {topCold && (
            <div
              style={{
                padding: '34px 20px',
                borderRadius: 32,
                background:
                  'linear-gradient(155deg, rgba(56,189,248,0.24) 0%, rgba(15,23,42,0.92) 100%)',
                border: '3px solid rgba(56, 189, 248, 0.75)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
                transform: `scale(${coldScale})`,
              }}
            >
              <span style={{ fontSize: 26, fontWeight: 900, color: '#7dd3fc' }}>
                ❄️ 최장기 미출현 1위
              </span>
              <ShortsLottoBall number={topCold.number} size={136} />
              <span style={{ fontSize: 38, fontWeight: 900, color: '#ffffff' }}>
                {topCold.droughtRounds}회 연속
              </span>
            </div>
          )}
        </div>
      </>
    );
  }

  if (phase === 'TREND_HOT') {
    return (
      <div
        style={{
          padding: '38px 34px',
          borderRadius: 36,
          background: 'rgba(15, 23, 42, 0.9)',
          border: '3px solid rgba(251, 113, 133, 0.65)',
          boxShadow: '0 20px 50px rgba(244, 63, 94, 0.18)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#fda4af' }}>
              HOT NUMBER RANKING
            </div>
            <div style={{ fontSize: 44, fontWeight: 900, color: '#ffffff' }}>
              최근 {trend.recentWindow}회 HOT TOP 5
            </div>
          </div>
          <span
            style={{
              padding: '10px 22px',
              borderRadius: 999,
              background: 'rgba(244, 63, 94, 0.25)',
              border: '2px solid #fb7185',
              color: '#fecdd3',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            강세 번호
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {trend.hotTop5.map((item, idx) => {
            const rowScale = spring({
              frame: sceneFrame,
              fps,
              delay: idx * 3,
              durationInFrames: 12,
            });
            const pct = (item.count / maxHotCount) * 100 * barProgress;
            const animatedCount = Math.max(
              1,
              Math.round(item.count * barProgress),
            );
            const isFirst = idx === 0;

            return (
              <div
                key={item.number}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  padding: '16px 22px',
                  borderRadius: 24,
                  background: isFirst
                    ? 'linear-gradient(135deg, rgba(244,63,94,0.28) 0%, rgba(30,41,59,0.92) 100%)'
                    : 'rgba(30, 41, 59, 0.78)',
                  border: isFirst
                    ? '2.5px solid #facc15'
                    : '1.5px solid rgba(251, 113, 133, 0.28)',
                  transform: `scale(${rowScale})`,
                }}
              >
                <span
                  style={{
                    width: 44,
                    fontSize: 30,
                    fontWeight: 900,
                    color: isFirst ? '#facc15' : '#94a3b8',
                    textAlign: 'center',
                  }}
                >
                  #{idx + 1}
                </span>
                <ShortsLottoBall
                  number={item.number}
                  size={92}
                  isHit={isFirst}
                />
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 900,
                        color: '#ffffff',
                      }}
                    >
                      {item.number}번
                    </span>
                    <span
                      style={{
                        fontSize: 34,
                        fontWeight: 900,
                        color: isFirst ? '#facc15' : '#fda4af',
                      }}
                    >
                      {animatedCount}회 출현
                    </span>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: 16,
                      borderRadius: 999,
                      background: 'rgba(15, 23, 42, 0.9)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(8, pct)}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: isFirst
                          ? 'linear-gradient(90deg, #fb7185, #facc15)'
                          : 'linear-gradient(90deg, #f43f5e, #fb7185)',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (phase === 'TREND_COLD') {
    return (
      <div
        style={{
          padding: '38px 34px',
          borderRadius: 36,
          background: 'rgba(15, 23, 42, 0.9)',
          border: '3px solid rgba(56, 189, 248, 0.65)',
          boxShadow: '0 20px 50px rgba(56, 189, 248, 0.18)',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#7dd3fc' }}>
              COLD STREAK RANKING
            </div>
            <div style={{ fontSize: 44, fontWeight: 900, color: '#ffffff' }}>
              최장기 미출현 COLD TOP 5
            </div>
          </div>
          <span
            style={{
              padding: '10px 22px',
              borderRadius: 999,
              background: 'rgba(56, 189, 248, 0.22)',
              border: '2px solid #38bdf8',
              color: '#bae6fd',
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            장기 잠복
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {trend.coldTop5.map((item, idx) => {
            const rowScale = spring({
              frame: sceneFrame,
              fps,
              delay: idx * 3,
              durationInFrames: 12,
            });
            const pct =
              (item.droughtRounds / maxColdDrought) * 100 * barProgress;
            const animatedRounds = Math.max(
              1,
              Math.round(item.droughtRounds * barProgress),
            );
            const isFirst = idx === 0;

            return (
              <div
                key={item.number}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  padding: '16px 22px',
                  borderRadius: 24,
                  background: isFirst
                    ? 'linear-gradient(135deg, rgba(56,189,248,0.28) 0%, rgba(30,41,59,0.92) 100%)'
                    : 'rgba(30, 41, 59, 0.78)',
                  border: isFirst
                    ? '2.5px solid #38bdf8'
                    : '1.5px solid rgba(56, 189, 248, 0.28)',
                  transform: `scale(${rowScale})`,
                }}
              >
                <span
                  style={{
                    width: 44,
                    fontSize: 30,
                    fontWeight: 900,
                    color: isFirst ? '#38bdf8' : '#94a3b8',
                    textAlign: 'center',
                  }}
                >
                  #{idx + 1}
                </span>
                <ShortsLottoBall
                  number={item.number}
                  size={92}
                  isNearMiss={isFirst}
                />
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 900,
                        color: '#ffffff',
                      }}
                    >
                      {item.number}번
                    </span>
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 900,
                        color: isFirst ? '#facc15' : '#7dd3fc',
                      }}
                    >
                      {animatedRounds}회 연속 미출현
                    </span>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: 16,
                      borderRadius: 999,
                      background: 'rgba(15, 23, 42, 0.9)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(8, pct)}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: isFirst
                          ? 'linear-gradient(90deg, #0284c7, #38bdf8, #facc15)'
                          : 'linear-gradient(90deg, #0369a1, #38bdf8)',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // TREND_DECADE (or fallback)
  const decadeColors = ['#facc15', '#38bdf8', '#fb7185', '#94a3b8', '#4ade80'];

  return (
    <>
      <div
        style={{
          padding: '38px 34px',
          borderRadius: 36,
          background: 'rgba(15, 23, 42, 0.9)',
          border: '3px solid rgba(56, 189, 248, 0.55)',
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
          transform: `scale(${interpolate(cardPop, [0, 1], [0.94, 1])})`,
        }}
      >
        <div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#38bdf8' }}>
            DECADE DISTRIBUTION
          </div>
          <div style={{ fontSize: 42, fontWeight: 900, color: '#ffffff' }}>
            최근 구간별 번호 쏠림 현황
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {(trend.decadeSummary || []).map((band, idx) => {
            const isTop = band.percent === maxDecadePct;
            const widthPct = Math.max(
              8,
              (band.percent / maxDecadePct) * 100 * barProgress,
            );
            const barColor = decadeColors[idx % decadeColors.length];

            return (
              <div
                key={band.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: '14px 20px',
                  borderRadius: 20,
                  background: isTop
                    ? 'rgba(250, 204, 21, 0.14)'
                    : 'rgba(30, 41, 59, 0.72)',
                  border: isTop
                    ? '2px solid #facc15'
                    : '1.5px solid rgba(148, 163, 184, 0.22)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span
                    style={{
                      fontSize: 30,
                      fontWeight: 900,
                      color: isTop ? '#fef08a' : '#e2e8f0',
                    }}
                  >
                    {band.label} 구간 {isTop ? '★ 최다' : ''}
                  </span>
                  <span
                    style={{
                      fontSize: 30,
                      fontWeight: 900,
                      color: barColor,
                    }}
                  >
                    {Math.round(band.percent * barProgress)}% ({band.count}개)
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 18,
                    borderRadius: 999,
                    background: 'rgba(15, 23, 42, 0.92)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${widthPct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          padding: '30px 34px',
          borderRadius: 30,
          background:
            'linear-gradient(135deg, rgba(250,204,21,0.18) 0%, rgba(15,23,42,0.92) 100%)',
          border: '2.5px solid rgba(250, 204, 21, 0.7)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontSize: 24,
            fontWeight: 900,
            color: '#facc15',
            marginBottom: 10,
          }}
        >
          WEEKLY SIGNAL SUMMARY
        </div>
        <div
          style={{
            fontSize: 34,
            fontWeight: 900,
            color: '#ffffff',
            lineHeight: 1.35,
            wordBreak: 'keep-all',
          }}
        >
          {trend.highlightNote}
        </div>
      </div>
    </>
  );
};
