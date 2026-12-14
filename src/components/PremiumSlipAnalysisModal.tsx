import React, { useState } from 'react';
import { LottoBall } from './LottoBall';
import { PremiumBadge } from './PremiumBadge';
import { UltraPremiumBadge } from './UltraPremiumBadge';
import {
  PremiumInsightCard,
  type PremiumInsightData,
} from './PremiumInsightCard';

export interface SlipPoint {
  num: number;
  row: number;
  col: number;
}

export interface DiagonalGroup {
  direction: 'DOWN_RIGHT' | 'DOWN_LEFT';
  numbers: number[];
}

export interface SlipGeometryAnalysis {
  points: SlipPoint[];
  paths: {
    sequential: [number, number][];
    mst: [number, number][];
    hull: number[];
  };
  shapeType: string;
  shapeSummary: string;
  patternScore: number;
  totalPathLength: number;
  mstLength: number;
  hullArea: number;
  coverageRatio: number;
  centroid: { row: number; col: number };
  centerOffset: number;
  diagonalGroups: DiagonalGroup[];
  rowDistribution: number[];
  colDistribution: number[];
  occupiedRows: number;
  occupiedCols: number;
  quadrants: {
    topLeft: number;
    topRight: number;
    bottomLeft: number;
    bottomRight: number;
  };
}

export interface PremiumSlipAnalysisSectionProps {
  gameLabel: string;
  numbers: number[];
  geometry: SlipGeometryAnalysis;
  insight: PremiumInsightData;
  tier?: 'PREMIUM' | 'ULTRA_PREMIUM';
}

type LineMode = 'sequential' | 'mst' | 'hull';

const CELL_SIZE = 100;
const HALF_CELL = 50;

function numToCenter(num: number): { x: number; y: number } {
  const row = Math.floor((num - 1) / 7);
  const col = (num - 1) % 7;
  return {
    x: col * CELL_SIZE + HALF_CELL,
    y: row * CELL_SIZE + HALF_CELL,
  };
}

export const PremiumSlipAnalysisSection: React.FC<
  PremiumSlipAnalysisSectionProps
> = ({ gameLabel, numbers, geometry, insight, tier = 'PREMIUM' }) => {
  const [lineMode, setLineMode] = useState<LineMode>('sequential');
  const isUltra = tier === 'ULTRA_PREMIUM';

  const selectedSet = new Set(numbers);

  const activeEdges: [number, number][] =
    lineMode === 'sequential'
      ? geometry.paths.sequential
      : lineMode === 'mst'
        ? geometry.paths.mst
        : geometry.paths.hull.length >= 2
          ? geometry.paths.hull.map((num, idx) => [
              num,
              geometry.paths.hull[(idx + 1) % geometry.paths.hull.length],
            ])
          : [];

  const hullPolygonPoints =
    geometry.paths.hull.length >= 3
      ? geometry.paths.hull
          .map((n) => {
            const pt = numToCenter(n);
            return `${pt.x},${pt.y}`;
          })
          .join(' ')
      : '';

  const centroidX = geometry.centroid.col * CELL_SIZE + HALF_CELL;
  const centroidY = geometry.centroid.row * CELL_SIZE + HALF_CELL;

  return (
    <div className="flex flex-col gap-4 mb-5">
      {/* Selected Numbers & Shape Type Banner */}
      <div
        className={`rounded-2xl p-4 sm:p-5 shadow-lg ${
          isUltra
            ? 'ultra-premium-card'
            : 'border border-amber-400/35 bg-gradient-to-br from-amber-500/10 via-surface/80 to-amber-500/5'
        }`}
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b ${
            isUltra ? 'border-slate-400/25' : 'border-amber-400/20'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            {isUltra ? <UltraPremiumBadge /> : <PremiumBadge />}
            <h3 className="font-display text-sm sm:text-base font-extrabold text-main m-0">
              {gameLabel} 로또용지 선 연결 패턴 판독 (7×7 격자)
            </h3>
          </div>
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 ${
              isUltra
                ? 'ultra-premium-badge'
                : 'bg-amber-500/15 text-amber-400 border border-amber-400/30'
            }`}
          >
            {geometry.shapeType}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            {numbers.map((num) => (
              <LottoBall key={num} number={num} size="sm" />
            ))}
          </div>
          <div
            className="flex items-center gap-1 rounded-xl bg-card/80 p-1 border border-glass-border overflow-x-auto max-w-full"
            role="tablist"
            aria-label="선 연결 방식 선택"
          >
            {(
              [
                { id: 'sequential', label: '번호순 연결' },
                { id: 'mst', label: '최소 거리망' },
                { id: 'hull', label: '외곽 도형' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={lineMode === tab.id}
                onClick={() => setLineMode(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[0.72rem] font-bold border-none cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                  lineMode === tab.id
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-transparent text-muted hover:text-main'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted mt-0 mb-4">{geometry.shapeSummary}</p>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* 7x7 Lotto Slip + SVG Overlay */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[290px] bg-[#fffaf8] rounded-xl border-2 border-[#c62828]/45 p-3 shadow-md relative">
              <div className="text-center text-[0.72rem] font-extrabold text-[#c62828] tracking-wider mb-2">
                HACTTO SLIP · {gameLabel}
              </div>
              <div className="relative aspect-square w-full">
                {/* 7x7 Grid Cells */}
                <div className="grid grid-cols-7 grid-rows-7 w-full h-full">
                  {Array.from({ length: 49 }, (_, idx) => {
                    const num = idx + 1;
                    if (num > 45) {
                      return <div key={`empty-${idx}`} />;
                    }
                    const isMarked = selectedSet.has(num);
                    return (
                      <div
                        key={num}
                        className="flex items-center justify-center relative"
                      >
                        <div
                          className={`w-[66%] h-[78%] rounded-[3px] border flex items-center justify-center text-[0.68rem] font-bold transition-colors ${
                            isMarked
                              ? 'border-[#c62828] bg-[#c62828]/15 text-[#b71c1c] font-black'
                              : 'border-[#c62828]/25 bg-white/70 text-[#c62828]/60'
                          }`}
                        >
                          {num}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* SVG Line Connection Overlay */}
                <svg
                  viewBox="0 0 700 700"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="slipLineGrad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#d97706" />
                      <stop offset="100%" stopColor="#dc2626" />
                    </linearGradient>
                  </defs>

                  {lineMode === 'hull' && hullPolygonPoints && (
                    <polygon
                      points={hullPolygonPoints}
                      fill="rgba(245, 158, 11, 0.22)"
                      stroke="url(#slipLineGrad)"
                      strokeWidth="7"
                      strokeLinejoin="round"
                    />
                  )}

                  {activeEdges.map(([fromNum, toNum], idx) => {
                    const p1 = numToCenter(fromNum);
                    const p2 = numToCenter(toNum);
                    return (
                      <line
                        key={`${fromNum}-${toNum}-${idx}`}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="url(#slipLineGrad)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={
                          lineMode === 'mst' ? '14 10' : undefined
                        }
                        opacity="0.92"
                      />
                    );
                  })}

                  {/* Centroid Marker */}
                  <g opacity="0.85">
                    <circle
                      cx={centroidX}
                      cy={centroidY}
                      r="12"
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="4"
                    />
                    <line
                      x1={centroidX - 18}
                      y1={centroidY}
                      x2={centroidX + 18}
                      y2={centroidY}
                      stroke="#0284c7"
                      strokeWidth="3.5"
                    />
                    <line
                      x1={centroidX}
                      y1={centroidY - 18}
                      x2={centroidX}
                      y2={centroidY + 18}
                      stroke="#0284c7"
                      strokeWidth="3.5"
                    />
                  </g>

                  {/* Selected Number Nodes */}
                  {numbers.map((num, idx) => {
                    const pt = numToCenter(num);
                    return (
                      <g key={`node-${num}`}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="32"
                          fill="#1c1917"
                          stroke="#fbbf24"
                          strokeWidth="6"
                        />
                        <text
                          x={pt.x}
                          y={pt.y + 10}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="30"
                          fontWeight="800"
                        >
                          {num}
                        </text>
                        {lineMode === 'sequential' && (
                          <g>
                            <circle
                              cx={pt.x + 26}
                              cy={pt.y - 26}
                              r="14"
                              fill="#f59e0b"
                            />
                            <text
                              x={pt.x + 26}
                              y={pt.y - 20}
                              textAnchor="middle"
                              fill="#1c1917"
                              fontSize="18"
                              fontWeight="900"
                            >
                              {idx + 1}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="mt-2 flex items-center justify-center gap-3 text-[0.65rem] font-semibold text-[#555]">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block w-2.5 h-0.5 bg-[#d97706]" />
                  연결선
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block w-2 h-2 rounded-full border border-[#0284c7]" />
                  무게중심
                </span>
              </div>
            </div>
          </div>

          {/* Quantitative Geometry Breakdown */}
          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="rounded-xl bg-card/80 border border-glass-border p-3.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-muted">
                  용지 공간 균형 지수
                </span>
                <span className="font-display text-lg font-black text-amber-400">
                  {geometry.patternScore}
                  <span className="text-xs font-semibold text-dim ml-1">
                    / 100
                  </span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface overflow-hidden border border-glass-border">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
                  style={{ width: `${geometry.patternScore}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-card/70 border border-glass-border p-3">
                <div className="text-[0.7rem] text-muted font-medium">
                  번호순 연결 총 길이
                </div>
                <div className="text-sm font-extrabold text-main mt-0.5">
                  {geometry.totalPathLength.toFixed(2)} 칸
                </div>
              </div>
              <div className="rounded-xl bg-card/70 border border-glass-border p-3">
                <div className="text-[0.7rem] text-muted font-medium">
                  최소 거리망 (MST)
                </div>
                <div className="text-sm font-extrabold text-main mt-0.5">
                  {geometry.mstLength.toFixed(2)} 칸
                </div>
              </div>
              <div className="rounded-xl bg-card/70 border border-glass-border p-3">
                <div className="text-[0.7rem] text-muted font-medium">
                  외곽 도형 면적 · 커버리지
                </div>
                <div className="text-sm font-extrabold text-main mt-0.5">
                  {geometry.hullArea.toFixed(1)} ({geometry.coverageRatio}%)
                </div>
              </div>
              <div className="rounded-xl bg-card/70 border border-glass-border p-3">
                <div className="text-[0.7rem] text-muted font-medium">
                  중심 편차 · 점유 행/열
                </div>
                <div className="text-sm font-extrabold text-main mt-0.5">
                  {geometry.centerOffset.toFixed(2)} · {geometry.occupiedRows}행{' '}
                  {geometry.occupiedCols}열
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-card/70 border border-glass-border p-3.5 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-muted whitespace-nowrap shrink-0">
                  4사분면 분포
                </span>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold text-main">
                  <span>좌상 {geometry.quadrants.topLeft}</span>
                  <span className="text-dim">·</span>
                  <span>우상 {geometry.quadrants.topRight}</span>
                  <span className="text-dim">·</span>
                  <span>좌하 {geometry.quadrants.bottomLeft}</span>
                  <span className="text-dim">·</span>
                  <span>우하 {geometry.quadrants.bottomRight}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-glass-border/50">
                <span className="font-bold text-muted">대각선 정렬</span>
                {geometry.diagonalGroups.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {geometry.diagonalGroups.slice(0, 3).map((g, idx) => (
                      <span
                        key={`${g.direction}-${idx}`}
                        className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/30 font-bold text-[0.7rem]"
                      >
                        {g.direction === 'DOWN_RIGHT' ? '↘' : '↙'}{' '}
                        {g.numbers.join('-')}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-dim font-medium">
                    특이 대각선 정렬 없음
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quantitative PREMIUM Mathematical Report */}
      <PremiumInsightCard
        insight={insight}
        algorithmName={
          isUltra
            ? `${gameLabel} U · PREMIUM 정량 분석`
            : `${gameLabel} PREMIUM 정량 분석`
        }
        tier={tier}
      />
    </div>
  );
};
