import React, { useState } from 'react';
import { LottoBall } from './LottoBall';
import { UltraPremiumBadge } from './UltraPremiumBadge';

export interface UltraZBreakdownItem {
  key: 'sum' | 'highLow' | 'oddEven' | 'decadeHhi' | 'ac' | 'consecutive';
  label: string;
  value: number;
  zScore: number;
  status: 'NORMAL' | 'CAUTION' | 'EXTREME';
}

export interface UltraBallTemporalDetail {
  num: number;
  currentGap: number;
  avgCycle: number;
  overdueRatio: number;
  ewmaMomentum: number;
  isCarryover: boolean;
  isNeighbor: boolean;
}

export interface UltraSlipAnalysisData {
  version: 'v1';
  overallScore: number;
  riskLevel: 'STABLE' | 'BALANCED' | 'VOLATILE';
  summaryHeadline: string;
  highlights: string[];
  anomaly: {
    regimeMode: 'NORMAL_REVERSION' | 'CAUTION_BALANCED' | 'EXTREME_ALERT';
    regimeCode: number;
    currentGap: number;
    currentHazardRate: number;
    markovAnomalyProb: number;
    latestCompositeZ: number;
    latestSeverity: 'NORMAL' | 'CAUTION' | 'EXTREME';
    candidateSeverity: 'NORMAL' | 'CAUTION' | 'EXTREME';
    isAnomaly: boolean;
    compositeZ: number;
    anomalyScore: number;
    regimeFitPercent: number;
    tags: string[];
    zBreakdown: UltraZBreakdownItem[];
  };
  temporal: {
    resonanceScore: number;
    avgOverdueRatio: number;
    avgHazardScore: number;
    avgEwmaMomentum: number;
    carryoverCount: number;
    carryoverNumbers: number[];
    neighborCount: number;
    neighborNumbers: number[];
    perBall: UltraBallTemporalDetail[];
  };
}

interface UltraPremiumSlipAnalysisSectionProps {
  gameLabel?: string;
  ultraAnalysis: UltraSlipAnalysisData;
}

const ANOMALY_TAG_LABELS: Record<string, string> = {
  HIGH_SUM: '고합계 이상',
  LOW_SUM: '저합계 이상',
  DECADE_CLUSTER: '구간 쏠림',
  EXTREME_HIGH_LOW: '고저 극단 편차',
  EXTREME_ODD_EVEN: '홀짝 극단 편차',
  LOW_AC: '저 AC 패턴',
  CONSECUTIVE_CLUSTER: '연속수 군집',
};

const REGIME_META: Record<
  UltraSlipAnalysisData['anomaly']['regimeMode'],
  { label: string; colorClass: string; desc: string }
> = {
  NORMAL_REVERSION: {
    label: '정상 회귀',
    colorClass: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35',
    desc: '평균 균형 조합에 유리한 안정 국면',
  },
  CAUTION_BALANCED: {
    label: '주의 균형',
    colorClass: 'bg-amber-500/15 text-amber-500 border-amber-500/35',
    desc: '편차 확대 가능성을 경계하는 중립 국면',
  },
  EXTREME_ALERT: {
    label: '이상 경계',
    colorClass: 'bg-rose-500/15 text-rose-500 border-rose-500/35',
    desc: '고변동성 이상 패턴 출현 경계 국면',
  },
};

const RISK_META: Record<
  UltraSlipAnalysisData['riskLevel'],
  { label: string; badgeClass: string }
> = {
  STABLE: {
    label: '안정 균형',
    badgeClass: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35',
  },
  BALANCED: {
    label: '주의 균형',
    badgeClass: 'bg-amber-500/15 text-amber-500 border-amber-500/35',
  },
  VOLATILE: {
    label: '고변동성 주의',
    badgeClass: 'bg-rose-500/15 text-rose-500 border-rose-500/35',
  },
};

const SEVERITY_LABEL: Record<'NORMAL' | 'CAUTION' | 'EXTREME', string> = {
  NORMAL: '정상',
  CAUTION: '주의',
  EXTREME: '극단',
};

export const UltraPremiumSlipAnalysisSection: React.FC<
  UltraPremiumSlipAnalysisSectionProps
> = ({ gameLabel, ultraAnalysis }) => {
  const [showAnomalyDetail, setShowAnomalyDetail] = useState(true);
  const [showTemporalDetail, setShowTemporalDetail] = useState(true);

  const { anomaly, temporal } = ultraAnalysis;
  const regimeInfo =
    REGIME_META[anomaly.regimeMode] ?? REGIME_META.NORMAL_REVERSION;
  const riskInfo = RISK_META[ultraAnalysis.riskLevel] ?? RISK_META.BALANCED;

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Hero Diagnosis Banner (Silver-Rainbow U · PREMIUM) */}
      <div className="ultra-premium-card rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3.5 border-b border-slate-400/25">
          <div className="flex items-center gap-2 flex-wrap">
            <UltraPremiumBadge />
            <h3 className="m-0 font-display text-sm sm:text-base font-extrabold text-main">
              {gameLabel ? `${gameLabel} ` : ''}이상 감지 · 시계열 공명 초고도화
              판독
            </h3>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.7rem] font-extrabold ${riskInfo.badgeClass}`}
          >
            {riskInfo.label}
          </span>
        </div>

        {/* Overall Score Gauge + Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-4 rounded-xl bg-card/75 border border-glass-border p-3.5 flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <span className="text-[0.72rem] font-bold text-muted">
                U · PREMIUM 종합 적합도
              </span>
              <span className="font-mono text-2xl font-black text-main tabular-nums">
                {ultraAnalysis.overallScore.toFixed(1)}
                <span className="text-xs font-bold text-muted ml-0.5">점</span>
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-surface overflow-hidden border border-glass-border/70">
              <div
                className="ultra-premium-progress h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, Math.min(100, ultraAnalysis.overallScore))}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[0.66rem] text-muted font-mono tabular-nums">
              <span>레짐 {anomaly.regimeFitPercent.toFixed(0)}%</span>
              <span>공명 {temporal.resonanceScore.toFixed(0)}점</span>
              <span>Z {anomaly.compositeZ.toFixed(2)}</span>
            </div>
          </div>

          <div className="md:col-span-8 flex flex-col gap-2">
            <p className="m-0 text-sm font-bold text-main leading-snug">
              {ultraAnalysis.summaryHeadline}
            </p>
            <ul className="m-0 pl-4 flex flex-col gap-1 text-xs text-muted leading-relaxed">
              {ultraAnalysis.highlights.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 2. Anomaly Detection & Regime Analysis */}
      <div className="rounded-2xl border border-glass-border bg-card/70 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/12 border border-rose-500/25 text-rose-500 text-xs font-extrabold">
              Z
            </span>
            <h4 className="m-0 text-sm font-extrabold text-main">
              이상 감지 & 추첨 레짐 정밀 진단
            </h4>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[0.66rem] font-extrabold ${regimeInfo.colorClass}`}
            >
              레짐: {regimeInfo.label}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAnomalyDetail((v) => !v)}
            className="text-[0.7rem] font-bold text-muted hover:text-main bg-surface border border-glass-border rounded-lg px-2 py-1 cursor-pointer"
          >
            {showAnomalyDetail ? '접기' : '펼치기'}
          </button>
        </div>

        {showAnomalyDetail && (
          <div className="flex flex-col gap-4">
            {/* 3 Regime KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-surface/80 border border-glass-border p-3">
                <div className="text-[0.68rem] font-semibold text-muted">
                  현재 추첨 레짐 · 연속 정상 갭
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-base font-extrabold text-main">
                    {regimeInfo.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-primary-cyan tabular-nums">
                    {anomaly.currentGap}회 연속 정상
                  </span>
                </div>
                <div className="mt-0.5 text-[0.65rem] text-dim">
                  {regimeInfo.desc}
                </div>
              </div>

              <div className="rounded-xl bg-surface/80 border border-glass-border p-3">
                <div className="text-[0.68rem] font-semibold text-muted">
                  마르코프 이상 확률 · Hazard
                </div>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-base font-extrabold text-amber-500">
                    {anomaly.markovAnomalyProb.toFixed(1)}%
                  </span>
                  <span className="text-xs font-bold text-muted">
                    Hazard {anomaly.currentHazardRate.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-0.5 text-[0.65rem] text-dim">
                  직전 회차 Z={anomaly.latestCompositeZ.toFixed(2)} (
                  {SEVERITY_LABEL[anomaly.latestSeverity]})
                </div>
              </div>

              <div className="rounded-xl bg-surface/80 border border-glass-border p-3">
                <div className="text-[0.68rem] font-semibold text-muted">
                  조합 복합 Z-score · 레짐 적합도
                </div>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span
                    className={`text-base font-extrabold ${
                      anomaly.candidateSeverity === 'EXTREME'
                        ? 'text-rose-500'
                        : anomaly.candidateSeverity === 'CAUTION'
                          ? 'text-amber-500'
                          : 'text-emerald-500'
                    }`}
                  >
                    Z {anomaly.compositeZ.toFixed(2)}
                  </span>
                  <span className="text-xs font-bold text-main">
                    적합도 {anomaly.regimeFitPercent.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-0.5 text-[0.65rem] text-dim">
                  조합 판정: {SEVERITY_LABEL[anomaly.candidateSeverity]} (이상치{' '}
                  {anomaly.anomalyScore.toFixed(0)}/100)
                </div>
              </div>
            </div>

            {/* Anomaly Tag Chips */}
            {anomaly.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[0.68rem] font-bold text-rose-500 mr-1">
                  감지된 이상 태그:
                </span>
                {anomaly.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded-full border border-rose-500/35 bg-rose-500/12 px-2.5 py-0.5 text-[0.68rem] font-bold text-rose-500"
                  >
                    {ANOMALY_TAG_LABELS[tag] ?? tag}
                  </span>
                ))}
              </div>
            )}

            {/* 6-Metric Z-Score Diverging Bar Chart */}
            <div className="rounded-xl bg-surface/60 border border-glass-border p-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-bold text-main">
                  6대 구조 지표별 Z-Score 편차 분포
                </span>
                <span className="text-[0.65rem] text-dim font-mono">
                  정상 밴드 ±1.5σ · 극단 ±2.2σ+
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {anomaly.zBreakdown.map((item) => {
                  const clampedZ = Math.max(-3, Math.min(3, item.zScore));
                  const pctFromCenter = (Math.abs(clampedZ) / 3) * 50;
                  const isPositive = clampedZ >= 0;
                  const barColor =
                    item.status === 'EXTREME'
                      ? 'bg-rose-500'
                      : item.status === 'CAUTION'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';
                  const textColor =
                    item.status === 'EXTREME'
                      ? 'text-rose-500'
                      : item.status === 'CAUTION'
                        ? 'text-amber-500'
                        : 'text-emerald-500';

                  return (
                    <div
                      key={item.key}
                      className="grid grid-cols-[84px_1fr_76px] sm:grid-cols-[100px_1fr_92px] items-center gap-2.5 text-xs"
                    >
                      <div className="flex flex-col">
                        <span className="font-bold text-main leading-tight">
                          {item.label}
                        </span>
                        <span className="text-[0.64rem] font-mono text-dim tabular-nums">
                          값 {item.value}
                        </span>
                      </div>

                      {/* Diverging Bar Track (-3 to +3) */}
                      <div className="relative h-4 rounded-full bg-card border border-glass-border/80 overflow-hidden">
                        {/* Shaded normal band (-1.5σ to +1.5σ = 25% to 75%) */}
                        <div
                          className="absolute top-0 bottom-0 bg-emerald-500/8 border-x border-emerald-500/20"
                          style={{ left: '25%', width: '50%' }}
                        />
                        {/* Center 0σ axis */}
                        <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-slate-400/50" />
                        {/* Value bar */}
                        <div
                          className={`absolute top-0.5 bottom-0.5 rounded-full transition-all duration-300 ${barColor}`}
                          style={{
                            left: isPositive ? '50%' : `${50 - pctFromCenter}%`,
                            width: `${Math.max(2, pctFromCenter)}%`,
                          }}
                        />
                      </div>

                      <div className="text-right font-mono tabular-nums">
                        <span className={`font-extrabold ${textColor}`}>
                          {item.zScore >= 0 ? '+' : ''}
                          {item.zScore.toFixed(2)}σ
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Temporal Resonance & Per-Ball Matrix */}
      <div className="rounded-2xl border border-glass-border bg-card/70 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-primary-cyan/12 border border-primary-cyan/25 text-primary-cyan text-xs font-extrabold">
              T
            </span>
            <h4 className="m-0 text-sm font-extrabold text-main">
              시계열 공명 · 회귀 압력 분석
            </h4>
            <span className="inline-flex items-center rounded-full border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-mono text-[0.66rem] font-extrabold text-primary-cyan tabular-nums">
              공명 {temporal.resonanceScore.toFixed(1)}점
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowTemporalDetail((v) => !v)}
            className="text-[0.7rem] font-bold text-muted hover:text-main bg-surface border border-glass-border rounded-lg px-2 py-1 cursor-pointer"
          >
            {showTemporalDetail ? '접기' : '펼치기'}
          </button>
        </div>

        {showTemporalDetail && (
          <div className="flex flex-col gap-3.5">
            {/* Summary Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl bg-surface/80 border border-glass-border p-2.5 text-center">
                <div className="text-[0.65rem] text-muted font-semibold">
                  평균 회귀 압력
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-main tabular-nums">
                  {temporal.avgOverdueRatio.toFixed(2)}×
                </div>
              </div>
              <div className="rounded-xl bg-surface/80 border border-glass-border p-2.5 text-center">
                <div className="text-[0.65rem] text-muted font-semibold">
                  평균 EWMA 모멘텀
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-primary-purple tabular-nums">
                  {temporal.avgEwmaMomentum.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-surface/80 border border-glass-border p-2.5 text-center">
                <div className="text-[0.65rem] text-muted font-semibold">
                  직전 회차 이월수
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-primary-cyan tabular-nums">
                  {temporal.carryoverCount}개
                </div>
              </div>
              <div className="rounded-xl bg-surface/80 border border-glass-border p-2.5 text-center">
                <div className="text-[0.65rem] text-muted font-semibold">
                  직전 회차 이웃수 (±1)
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-emerald-500 tabular-nums">
                  {temporal.neighborCount}개
                </div>
              </div>
            </div>

            {/* 6-Ball Temporal Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {temporal.perBall.map((ball) => {
                const ratioPct = Math.min(100, (ball.overdueRatio / 2.2) * 100);
                return (
                  <div
                    key={ball.num}
                    className="rounded-xl bg-surface/75 border border-glass-border p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <LottoBall number={ball.num} size="sm" />
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {ball.isCarryover && (
                          <span className="rounded-full bg-primary-cyan/15 border border-primary-cyan/35 px-1.5 py-0.5 text-[0.6rem] font-extrabold text-primary-cyan">
                            이월수
                          </span>
                        )}
                        {ball.isNeighbor && (
                          <span className="rounded-full bg-primary-purple/15 border border-primary-purple/35 px-1.5 py-0.5 text-[0.6rem] font-extrabold text-primary-purple">
                            이웃수
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.65rem] font-mono text-muted tabular-nums">
                        <span>미출현 {ball.currentGap}회</span>
                        <span>주기 {ball.avgCycle.toFixed(1)}회</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-card overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            ball.overdueRatio >= 1.5
                              ? 'bg-amber-500'
                              : 'bg-primary-cyan'
                          }`}
                          style={{ width: `${Math.max(8, ratioPct)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[0.64rem] font-mono tabular-nums">
                        <span className="text-dim">
                          압력 {ball.overdueRatio.toFixed(2)}×
                        </span>
                        <span className="font-bold text-main">
                          EWMA {ball.ewmaMomentum.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
