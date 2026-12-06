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

export const FridayPremiumShorts: React.FC<{ manifest: ShortsManifest }> = ({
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
  const p = manifest.premiumAnalysis;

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

  const markedSet = new Set(p?.numbers || []);

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        background:
          'linear-gradient(180deg, #422006 0%, #0f172a 48%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '90px 60px 116px',
        color: '#f8fafc',
        fontFamily: "'Pretendard', sans-serif",
        boxSizing: 'border-box',
      }}
    >
      {/* Top Bar */}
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
            background: 'rgba(250, 204, 21, 0.2)',
            border: '2px solid #facc15',
            color: '#fef08a',
            fontSize: 28,
            fontWeight: 900,
          }}
        >
          금 18:00 · {p?.gameLabel || '게임 E'} PREMIUM 해부
        </span>
        <span style={{ fontSize: 30, fontWeight: 800, color: '#facc15' }}>
          제 {manifest.episode}회
        </span>
      </div>

      {/* Game E Balls Strip */}
      {p && (
        <div
          style={{
            padding: '24px 28px',
            borderRadius: 28,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(250, 204, 21, 0.6)',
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
            <span style={{ fontSize: 26, fontWeight: 900, color: '#facc15' }}>
              AI ONE-PICK · {p.algorithmName}
            </span>
            <span style={{ fontSize: 24, fontWeight: 800, color: '#94a3b8' }}>
              아침 7시 공개 조합
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            {p.numbers.map((num) => (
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
                  boxShadow: '0 8px 20px rgba(0,0,0,0.4)',
                }}
              >
                {num}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Dynamic Panel */}
      {p && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 24,
            margin: '24px 0',
            transform: `scale(${interpolate(pop, [0, 1], [0.95, 1])})`,
          }}
        >
          {/* 7x7 Slip Geometry Card */}
          <div
            style={{
              padding: 32,
              borderRadius: 32,
              background: 'rgba(15, 23, 42, 0.9)',
              border: '2px solid rgba(250, 204, 21, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 28,
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 52px)',
                gap: 8,
              }}
            >
              {Array.from({ length: 45 }, (_, i) => i + 1).map((n) => {
                const active = markedSet.has(n);
                return (
                  <div
                    key={n}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 10,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      fontWeight: 900,
                      background: active ? '#facc15' : 'rgba(30, 41, 59, 0.8)',
                      color: active ? '#0f172a' : '#64748b',
                      boxShadow: active
                        ? '0 0 18px rgba(250,204,21,0.7)'
                        : 'none',
                    }}
                  >
                    {n}
                  </div>
                );
              })}
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 800, color: '#facc15' }}>
                7×7 용지 기하학 패턴
              </div>
              <div style={{ fontSize: 40, fontWeight: 900, color: '#ffffff' }}>
                {p.geometry.shapeType}
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, color: '#fde047' }}>
                패턴 점수 {p.geometry.patternScore}점
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#cbd5e1' }}>
                용지 분산도 {p.geometry.coverageRatio}% (
                {p.geometry.occupiedRows}행·{p.geometry.occupiedCols}열)
              </div>
            </div>
          </div>

          {/* Core Stats & Co-occurrence & Historical Sim Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 18,
            }}
          >
            <div
              style={{
                padding: 28,
                borderRadius: 26,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '1.5px solid rgba(148, 163, 184, 0.28)',
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 800, color: '#94a3b8' }}>
                핵심 통계
              </div>
              <div
                style={{
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#fff',
                  marginTop: 8,
                }}
              >
                총합 {p.stats.sum} · 홀짝 {p.stats.oddCount}:{p.stats.evenCount}
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#cbd5e1',
                  marginTop: 6,
                }}
              >
                고저 {p.stats.lowCount}:{p.stats.highCount} · AC값{' '}
                {p.stats.acValue}
              </div>
            </div>

            <div
              style={{
                padding: 28,
                borderRadius: 26,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '1.5px solid rgba(250, 204, 21, 0.4)',
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 800, color: '#facc15' }}>
                동반 출현 & 역대 백테스트
              </div>
              <div
                style={{
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#fff',
                  marginTop: 8,
                }}
              >
                연결도 {p.cooccurrence.connectivityScore}점
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#fde047',
                  marginTop: 6,
                }}
              >
                역대 {p.historicalSim.totalWins}회 당첨 (최고{' '}
                {p.historicalSim.bestRankLabel})
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Subtitle & 07:00 CTA */}
      <div
        style={{
          padding: '26px 32px',
          borderRadius: 28,
          background: 'rgba(2, 6, 23, 0.9)',
          border: '2px solid rgba(250, 204, 21, 0.6)',
          fontSize: 34,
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
