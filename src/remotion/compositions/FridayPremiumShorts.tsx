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
import { EveningSceneShell } from '../components/EveningSceneShell';
import { ShortsLottoBall } from '../components/ShortsLottoBall';

const GRID_CELL_SIZE = 54;
const GRID_GAP = 8;
const GRID_STEP = GRID_CELL_SIZE + GRID_GAP; // 62
const GRID_HALF = GRID_CELL_SIZE / 2; // 27
const GRID_TOTAL_SIZE = 7 * GRID_CELL_SIZE + 6 * GRID_GAP; // 426

function getSlipCellCenter(num: number): { x: number; y: number } {
  const row = Math.floor((num - 1) / 7);
  const col = (num - 1) % 7;
  return {
    x: col * GRID_STEP + GRID_HALF,
    y: row * GRID_STEP + GRID_HALF,
  };
}

function computeFallbackCentroid(numbers: number[]): {
  row: number;
  col: number;
} {
  if (numbers.length === 0) return { row: 3, col: 3 };
  let sumRow = 0;
  let sumCol = 0;
  for (const n of numbers) {
    sumRow += Math.floor((n - 1) / 7);
    sumCol += (n - 1) % 7;
  }
  return {
    row: Number((sumRow / numbers.length).toFixed(2)),
    col: Number((sumCol / numbers.length).toFixed(2)),
  };
}

function computeFallbackSequential(numbers: number[]): [number, number][] {
  const sorted = [...numbers].sort((a, b) => a - b);
  const edges: [number, number][] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    edges.push([sorted[i], sorted[i + 1]]);
  }
  return edges;
}

function computeFallbackHull(numbers: number[]): number[] {
  const pts = [...numbers]
    .sort((a, b) => a - b)
    .map((n) => ({
      n,
      x: (n - 1) % 7,
      y: Math.floor((n - 1) / 7),
    }))
    .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  if (pts.length <= 2) return pts.map((p) => p.n);

  const cross = (
    o: { x: number; y: number },
    a: { x: number; y: number },
    b: { x: number; y: number },
  ) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: typeof pts = [];
  for (const p of pts) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
    ) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: typeof pts = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
    ) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper].map((p) => p.n);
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

  if (phase === 'OUTRO' || activeScene?.type === 'OUTRO') {
    const showSubscribeCta =
      typeof activeScene?.visualData?.showSubscribeCta === 'boolean'
        ? activeScene.visualData.showSubscribeCta
        : undefined;
    return (
      <Sequence
        from={activeScene.startFrame}
        durationInFrames={activeScene.durationInFrames}
      >
        <HacttoPromoOutro
          subtitle={activeScene.subtitle}
          showSubscribeCta={showSubscribeCta}
        />
      </Sequence>
    );
  }

  const contentScenes = manifest.scenes.filter(
    (s) =>
      s.type !== 'OUTRO' &&
      s.id !== 'scene-weekly-intro' &&
      s.visualData?.phase !== 'WEEKLY_INTRO',
  );
  const stepIndex = Math.max(
    0,
    contentScenes.findIndex((s) => s.id === activeScene?.id),
  );

  const cardPop = spring({ frame: sceneFrame, fps, durationInFrames: 14 });
  const barProgress = interpolate(sceneFrame, [4, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const numbers = p?.numbers || [];
  const isSundayWinning =
    manifest.dayType === 'SUN_WINNING_PREMIUM' || p?.mode === 'SUNDAY_WINNING';

  const centroid = p?.geometry.centroid || computeFallbackCentroid(numbers);
  const sequentialEdges =
    p?.geometry.paths?.sequential && p.geometry.paths.sequential.length > 0
      ? p.geometry.paths.sequential
      : computeFallbackSequential(numbers);
  const hullNumbers =
    p?.geometry.paths?.hull && p.geometry.paths.hull.length >= 3
      ? p.geometry.paths.hull
      : computeFallbackHull(numbers);
  const hullPolygonPoints =
    hullNumbers.length >= 3
      ? hullNumbers
          .map((n) => {
            const pt = getSlipCellCenter(n);
            return `${pt.x},${pt.y}`;
          })
          .join(' ')
      : '';
  const centroidPx = {
    x: centroid.col * GRID_STEP + GRID_HALF,
    y: centroid.row * GRID_STEP + GRID_HALF,
  };
  const centroidPop = spring({
    frame: sceneFrame,
    fps,
    delay: 22,
    durationInFrames: 12,
  });
  const lineSettleOpacity = interpolate(sceneFrame, [26, 40], [0.85, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const hullOpacity = interpolate(sceneFrame, [16, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <EveningSceneShell
      theme="amber"
      badgeLabel={
        isSundayWinning
          ? `일 20:00 · 1등 번호 PREMIUM 역해부`
          : `금 18:00 · ${p?.gameLabel || '게임 E'} PREMIUM 해부`
      }
      episode={manifest.episode}
      stepIndex={stepIndex}
      totalSteps={contentScenes.length}
      subtitle={activeScene?.subtitle || manifest.title}
      sceneFrame={sceneFrame}
    >
      {p && (
        <>
          {/* Compact Persistent Header Strip */}
          <div
            style={{
              padding: '22px 26px',
              borderRadius: 28,
              background: 'rgba(15, 23, 42, 0.9)',
              border: '2px solid rgba(250, 204, 21, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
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
                {isSundayWinning
                  ? `제 ${manifest.episode}회 실제 1등 번호 · 통계 분포: ${(p.profileClassification || 'PREMIUM 프로파일').replace(/형$/, '')}`
                  : `AI ONE-PICK · ${p.algorithmName}`}
              </span>
              <span style={{ fontSize: 23, fontWeight: 800, color: '#cbd5e1' }}>
                {isSundayWinning
                  ? p.bonusNumber
                    ? `+ 보너스 ${p.bonusNumber}`
                    : '역대 분포 프로파일'
                  : '아침 7시 공개 조합'}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              {numbers.map((num, idx) => (
                <ShortsLottoBall
                  key={num}
                  number={num}
                  size={108}
                  animatePop={phase === 'PREMIUM_HOOK'}
                  delay={idx * 3}
                  popDuration={12}
                  isHit={phase === 'PREMIUM_HOOK'}
                />
              ))}
            </div>
          </div>

          {/* Phase 1: PREMIUM_HOOK */}
          {phase === 'PREMIUM_HOOK' && (
            <div
              style={{
                padding: '44px 36px',
                borderRadius: 34,
                background:
                  'linear-gradient(145deg, rgba(250,204,21,0.2) 0%, rgba(15,23,42,0.94) 100%)',
                border: '3px solid #facc15',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
                transform: `scale(${interpolate(cardPop, [0, 1], [0.92, 1])})`,
              }}
            >
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: '#fde047',
                  letterSpacing: '0.08em',
                }}
              >
                HACTTO PREMIUM DEEP DIVE
              </div>
              <div
                style={{
                  fontSize: 50,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.3,
                  wordBreak: 'keep-all',
                }}
              >
                {isSundayWinning ? (
                  <>
                    제 {manifest.episode}회 1등 번호
                    <br />
                    <span style={{ color: '#facc15' }}>PREMIUM 역해부</span>
                  </>
                ) : (
                  <>
                    아침 7시 공개된 {p.gameLabel}
                    <br />
                    <span style={{ color: '#facc15' }}>
                      PREMIUM 알고리즘 해부
                    </span>
                  </>
                )}
              </div>
              {isSundayWinning && p.profileClassification && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignSelf: 'center',
                    padding: '8px 20px',
                    borderRadius: 999,
                    background: 'rgba(250, 204, 21, 0.16)',
                    border: '1.5px solid rgba(250, 204, 21, 0.65)',
                    fontSize: 26,
                    fontWeight: 900,
                    color: '#fde047',
                  }}
                >
                  종합 통계 분포 · {p.profileClassification.replace(/형$/, '')}
                </div>
              )}
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#cbd5e1',
                }}
              >
                7×7 용지 기하학 · 핵심 통계 · 동반출현 · 역대 백테스트
              </div>
            </div>
          )}

          {/* Phase 2: PREMIUM_GEOMETRY (Progressive 7x7 cell lighting + SVG lines + centroid) */}
          {phase === 'PREMIUM_GEOMETRY' && (
            <div
              style={{
                padding: '34px 30px',
                borderRadius: 34,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '3px solid rgba(250, 204, 21, 0.65)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 28,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: GRID_TOTAL_SIZE,
                  height: GRID_TOTAL_SIZE,
                  flexShrink: 0,
                }}
              >
                {/* Layer 1 & 2: Hull Polygon + Animated Sequential Connecting Lines */}
                <svg
                  width={GRID_TOTAL_SIZE}
                  height={GRID_TOTAL_SIZE}
                  viewBox={`0 0 ${GRID_TOTAL_SIZE} ${GRID_TOTAL_SIZE}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 2,
                    pointerEvents: 'none',
                  }}
                >
                  {hullPolygonPoints && (
                    <polygon
                      points={hullPolygonPoints}
                      fill="rgba(250, 204, 21, 0.12)"
                      stroke="rgba(250, 204, 21, 0.35)"
                      strokeWidth={1.5}
                      strokeDasharray="6 5"
                      opacity={hullOpacity}
                    />
                  )}
                  {sequentialEdges.map(([fromNum, toNum], edgeIdx) => {
                    const a = getSlipCellCenter(fromNum);
                    const b = getSlipCellCenter(toNum);
                    const length = Math.hypot(b.x - a.x, b.y - a.y);
                    const edgeStart = edgeIdx * 4 + 4;
                    const drawProgress = interpolate(
                      sceneFrame,
                      [edgeStart, edgeStart + 8],
                      [0, 1],
                      {
                        extrapolateLeft: 'clamp',
                        extrapolateRight: 'clamp',
                      },
                    );
                    if (drawProgress <= 0) return null;
                    return (
                      <line
                        key={`${fromNum}-${toNum}`}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#facc15"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeDasharray={length}
                        strokeDashoffset={length * (1 - drawProgress)}
                        opacity={lineSettleOpacity}
                      />
                    );
                  })}
                </svg>

                {/* 7x7 Grid Cells (Marked 6 cells elevated to zIndex 3 so digits stay crisp above lines) */}
                <div
                  style={{
                    position: 'relative',
                    display: 'grid',
                    gridTemplateColumns: `repeat(7, ${GRID_CELL_SIZE}px)`,
                    gap: GRID_GAP,
                  }}
                >
                  {Array.from({ length: 45 }, (_, i) => i + 1).map((n) => {
                    const matchIdx = numbers.indexOf(n);
                    const isTarget = matchIdx >= 0;
                    const lit = isTarget && sceneFrame >= matchIdx * 4 + 2;
                    const cellScale = lit
                      ? spring({
                          frame: sceneFrame,
                          fps,
                          delay: matchIdx * 4 + 2,
                          durationInFrames: 10,
                        })
                      : 1;

                    return (
                      <div
                        key={n}
                        style={{
                          position: 'relative',
                          zIndex: lit ? 3 : 1,
                          width: GRID_CELL_SIZE,
                          height: GRID_CELL_SIZE,
                          borderRadius: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 22,
                          fontWeight: 900,
                          background: lit
                            ? '#facc15'
                            : 'rgba(30, 41, 59, 0.82)',
                          color: lit ? '#0f172a' : '#64748b',
                          boxShadow: lit
                            ? '0 0 18px rgba(250, 204, 21, 0.8)'
                            : 'none',
                          transform: `scale(${cellScale})`,
                        }}
                      >
                        {n}
                      </div>
                    );
                  })}
                </div>

                {/* Layer 4: Cyan Centroid Crosshair & Target Ring */}
                {sceneFrame >= 22 && (
                  <svg
                    width={GRID_TOTAL_SIZE}
                    height={GRID_TOTAL_SIZE}
                    viewBox={`0 0 ${GRID_TOTAL_SIZE} ${GRID_TOTAL_SIZE}`}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: 4,
                      pointerEvents: 'none',
                    }}
                  >
                    <g
                      transform={`translate(${centroidPx.x}, ${centroidPx.y}) scale(${centroidPop})`}
                    >
                      <circle
                        r={16}
                        fill="rgba(34, 211, 238, 0.2)"
                        stroke="#22d3ee"
                        strokeWidth={2.5}
                      />
                      <line
                        x1={-11}
                        y1={0}
                        x2={11}
                        y2={0}
                        stroke="#22d3ee"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                      <line
                        x1={0}
                        y1={-11}
                        x2={0}
                        y2={11}
                        stroke="#22d3ee"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                      <circle r={4} fill="#ffffff" />
                    </g>
                  </svg>
                )}
              </div>

              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div
                  style={{ fontSize: 25, fontWeight: 900, color: '#facc15' }}
                >
                  7×7 용지 기하학 패턴
                </div>
                <div
                  style={{ fontSize: 40, fontWeight: 900, color: '#ffffff' }}
                >
                  {p.geometry.shapeType}
                </div>
                <div
                  style={{ fontSize: 30, fontWeight: 900, color: '#fde047' }}
                >
                  {isSundayWinning ? '패턴 지표' : '패턴 점수'}{' '}
                  {Math.round(p.geometry.patternScore * barProgress)}점
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 14,
                    borderRadius: 999,
                    background: 'rgba(30, 41, 59, 0.9)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(8, p.geometry.patternScore * barProgress))}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: 'linear-gradient(90deg, #f59e0b, #facc15)',
                    }}
                  />
                </div>
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 700,
                    color: '#cbd5e1',
                    lineHeight: 1.35,
                  }}
                >
                  분산도 {p.geometry.coverageRatio}% ({p.geometry.occupiedRows}
                  행 · {p.geometry.occupiedCols}열)
                </div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    alignSelf: 'flex-start',
                    padding: '8px 14px',
                    borderRadius: 999,
                    background: 'rgba(34, 211, 238, 0.14)',
                    border: '1.5px solid rgba(34, 211, 238, 0.6)',
                    fontSize: 21,
                    fontWeight: 800,
                    color: '#67e8f9',
                  }}
                >
                  <span>⊕</span>
                  <span>
                    무게중심 {(centroid.row + 1).toFixed(1)}행 ·{' '}
                    {(centroid.col + 1).toFixed(1)}열
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Phase 3: PREMIUM_STATS (Core stats golden-zone + Co-occurrence pairs) */}
          {phase === 'PREMIUM_STATS' && (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 16,
                }}
              >
                {[
                  {
                    label: '번호 총합',
                    value: `${Math.round(p.stats.sum * barProgress)}`,
                    sub: '골든존 100~175',
                  },
                  {
                    label: '홀짝 비율',
                    value: `${p.stats.oddCount} : ${p.stats.evenCount}`,
                    sub: '균형 배분 체크',
                  },
                  {
                    label: '고저 비율',
                    value: `${p.stats.lowCount} : ${p.stats.highCount}`,
                    sub: '22 기준 저/고',
                  },
                  {
                    label: 'AC 복잡도',
                    value: `${Math.round(p.stats.acValue * barProgress)}`,
                    sub: '권장 7 이상',
                  },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    style={{
                      padding: '26px 24px',
                      borderRadius: 26,
                      background: 'rgba(15, 23, 42, 0.9)',
                      border: '2px solid rgba(250, 204, 21, 0.45)',
                      transform: `scale(${spring({
                        frame: sceneFrame,
                        fps,
                        delay: idx * 3,
                        durationInFrames: 12,
                      })})`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 24,
                        fontWeight: 800,
                        color: '#94a3b8',
                      }}
                    >
                      {stat.label}
                    </div>
                    <div
                      style={{
                        fontSize: 46,
                        fontWeight: 900,
                        color: '#facc15',
                        marginTop: 6,
                      }}
                    >
                      {stat.value}
                    </div>
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        color: '#cbd5e1',
                        marginTop: 4,
                      }}
                    >
                      {stat.sub}
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  padding: '26px 30px',
                  borderRadius: 28,
                  background:
                    'linear-gradient(135deg, rgba(168,85,247,0.22), rgba(15,23,42,0.92))',
                  border: '2.5px solid rgba(192, 132, 252, 0.65)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 20,
                }}
              >
                <div>
                  <div
                    style={{ fontSize: 24, fontWeight: 800, color: '#d8b4fe' }}
                  >
                    동반 출현 네트워크 시너지
                  </div>
                  <div
                    style={{
                      fontSize: 40,
                      fontWeight: 900,
                      color: '#ffffff',
                      marginTop: 4,
                    }}
                  >
                    연결도{' '}
                    {Math.round(p.cooccurrence.connectivityScore * barProgress)}
                    점
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  {(p.cooccurrence.topPairs || []).slice(0, 2).map((tp, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 14px',
                        borderRadius: 20,
                        background: 'rgba(15, 23, 42, 0.85)',
                        border: '1.5px solid rgba(250, 204, 21, 0.45)',
                      }}
                    >
                      <ShortsLottoBall number={tp.pair[0]} size={58} />
                      <ShortsLottoBall number={tp.pair[1]} size={58} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Phase 4: PREMIUM_SIM_CTA (or fallback) */}
          {phase !== 'PREMIUM_HOOK' &&
            phase !== 'PREMIUM_GEOMETRY' &&
            phase !== 'PREMIUM_STATS' && (
              <>
                <div
                  style={{
                    padding: '30px 26px',
                    borderRadius: 32,
                    background: 'rgba(15, 23, 42, 0.92)',
                    border: '3px solid #facc15',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 14,
                    textAlign: 'center',
                  }}
                >
                  {[
                    ['1등', p.historicalSim.win1],
                    ['2등', p.historicalSim.win2],
                    ['3등', p.historicalSim.win3],
                    ['4등', p.historicalSim.win4],
                    ['5등', p.historicalSim.win5],
                    ['총 당첨', p.historicalSim.totalWins],
                  ].map(([label, cnt], idx) => (
                    <div
                      key={String(label)}
                      style={{
                        padding: '18px 10px',
                        borderRadius: 20,
                        background:
                          Number(cnt) > 0
                            ? 'rgba(250, 204, 21, 0.18)'
                            : 'rgba(30, 41, 59, 0.78)',
                        border:
                          Number(cnt) > 0
                            ? '2px solid rgba(250, 204, 21, 0.7)'
                            : '1.5px solid rgba(148, 163, 184, 0.2)',
                        transform: `scale(${spring({
                          frame: sceneFrame,
                          fps,
                          delay: idx * 2,
                          durationInFrames: 12,
                        })})`,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 24,
                          fontWeight: 700,
                          color: '#cbd5e1',
                        }}
                      >
                        {label}
                      </div>
                      <div
                        style={{
                          fontSize: 42,
                          fontWeight: 900,
                          color: Number(cnt) > 0 ? '#facc15' : '#94a3b8',
                          marginTop: 4,
                        }}
                      >
                        {Math.round(Number(cnt) * barProgress)}회
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    padding: '28px 32px',
                    borderRadius: 30,
                    background:
                      'linear-gradient(135deg, rgba(56,189,248,0.22), rgba(15,23,42,0.94))',
                    border: '2.5px solid #38bdf8',
                    textAlign: 'center',
                    transform: `scale(${interpolate(cardPop, [0, 1], [0.94, 1])})`,
                  }}
                >
                  <div
                    style={{
                      fontSize: 26,
                      fontWeight: 900,
                      color: '#7dd3fc',
                      marginBottom: 8,
                    }}
                  >
                    {isSundayWinning
                      ? '내 번호도 똑같은 PREMIUM 7×7 엔진으로 무료 분석 · hactto.com'
                      : '게임 A~D 나머지 4조합은 오늘 아침 7시 영상에서 확인!'}
                  </div>
                  <div
                    style={{
                      fontSize: 30,
                      fontWeight: 800,
                      color: '#ffffff',
                      lineHeight: 1.38,
                      wordBreak: 'keep-all',
                    }}
                  >
                    {p.summaryLine}
                  </div>
                </div>
              </>
            )}
        </>
      )}
    </EveningSceneShell>
  );
};
