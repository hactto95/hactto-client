import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { LottoBall } from './LottoBall';
import { PremiumBadge } from './PremiumBadge';
import { UltraPremiumBadge } from './UltraPremiumBadge';
import { type AlgorithmTier, PREMIUM_METRIC_LABELS } from '../utils';

export interface PremiumPairStrength {
  pair: [number, number];
  strength: number;
}

export interface PremiumInsightData {
  connectivityScore: number;
  topPairs: PremiumPairStrength[];
  metrics: Record<string, number>;
}

interface PremiumInsightCardProps {
  insight: PremiumInsightData;
  algorithmName?: string;
  tier?: AlgorithmTier;
  className?: string;
}

interface MetricTooltipPillProps {
  label: string;
  valueText: string;
  description: string;
  guide: string;
}

const MetricTooltipPill: React.FC<MetricTooltipPillProps> = ({
  label,
  valueText,
  description,
  guide,
}) => {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    placeBelow: boolean;
  }>({ left: 0, top: 0, placeBelow: false });
  const triggerRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const tooltipHalfWidth = 145;
    const estimatedHeight = 140;
    const placeBelow = rect.top < estimatedHeight + 16;
    const rawLeft = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      tooltipHalfWidth + 12,
      Math.min(window.innerWidth - tooltipHalfWidth - 12, rawLeft),
    );
    setCoords({
      left: clampedLeft,
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      placeBelow,
    });
  }, []);

  const openTooltip = useCallback(() => {
    updatePosition();
    setVisible(true);
  }, [updatePosition]);

  useEffect(() => {
    if (!visible) return;
    const handleClose = () => setVisible(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVisible(false);
    };
    const handleOutside = (e: PointerEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setVisible(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    document.addEventListener('pointerdown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
      document.removeEventListener('pointerdown', handleOutside);
    };
  }, [visible]);

  return (
    <>
      <div
        ref={triggerRef}
        tabIndex={0}
        role="button"
        aria-label={`${label} 설명 보기`}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') openTooltip();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setVisible(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (visible) setVisible(false);
          else openTooltip();
        }}
        onFocus={openTooltip}
        onBlur={() => setVisible(false)}
        className="group rounded-xl bg-card/60 border border-glass-border px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-help transition-all duration-200 hover:border-amber-400/50 hover:bg-amber-500/10 focus:outline-none focus:border-amber-400/60"
      >
        <span className="text-xs text-muted font-medium flex items-center gap-1 min-w-0">
          <span className="truncate">{label}</span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0 text-dim/80 group-hover:text-amber-400 transition-colors"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        </span>
        <span className="text-xs font-extrabold text-main shrink-0">
          {valueText}
        </span>
      </div>

      {visible &&
        createPortal(
          <div
            className={`pointer-events-none fixed z-[99999] w-[290px] max-w-[calc(100vw-24px)] rounded-xl border border-amber-400/35 bg-modal px-3.5 py-2.5 text-left text-[0.73rem] leading-relaxed text-main shadow-2xl backdrop-blur-md break-keep ${
              coords.placeBelow
                ? '-translate-x-1/2 translate-y-0'
                : '-translate-x-1/2 -translate-y-full'
            }`}
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
            }}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-amber-400/20 pb-1">
              <span className="font-bold text-amber-400 whitespace-nowrap">
                {label}
              </span>
              <span className="font-extrabold text-main whitespace-nowrap">
                {valueText}
              </span>
            </div>
            <p className="m-0 text-muted whitespace-normal">{description}</p>
            <div className="mt-2 rounded-lg bg-amber-500/12 dark:bg-amber-500/10 border border-amber-500/35 dark:border-amber-400/25 px-2.5 py-1.5 text-[0.7rem] font-semibold text-amber-800 dark:text-amber-300 leading-snug">
              해석 기준: {guide}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export const PremiumInsightCard: React.FC<PremiumInsightCardProps> = ({
  insight,
  algorithmName,
  tier = 'PREMIUM',
  className = '',
}) => {
  if (!insight || typeof insight.connectivityScore !== 'number') return null;

  const isUltra = tier === 'ULTRA_PREMIUM';
  const score = Math.max(
    0,
    Math.min(100, Math.round(insight.connectivityScore)),
  );
  const topPairs = Array.isArray(insight.topPairs)
    ? insight.topPairs.slice(0, 3)
    : [];
  const metricEntries = Object.entries(insight.metrics || {});
  const regimeCode = insight.metrics?.regimeCode;
  const regimeLabel =
    regimeCode === 0
      ? '정상 회귀 국면 (이상 패턴 소프트 회피)'
      : regimeCode === 2
        ? '이변 경계 국면 (경계 다양성 가중)'
        : regimeCode === 1
          ? '균형 주의 국면 (중립 소프트 정규화)'
          : null;

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 shadow-lg ${
        isUltra
          ? 'ultra-premium-card'
          : 'border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-surface/70 to-amber-500/5'
      } ${className}`}
    >
      {/* Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b ${
          isUltra ? 'border-slate-300/30' : 'border-amber-400/20'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {isUltra ? <UltraPremiumBadge /> : <PremiumBadge />}
          <h4 className="font-display text-sm sm:text-base font-extrabold text-main m-0">
            {isUltra
              ? '초고도화 레짐·시계열 심층 탐색 리포트'
              : '수학적 연결 구조 분석 리포트'}
          </h4>
        </div>
        {algorithmName && (
          <span
            className={`text-xs font-semibold ${
              isUltra
                ? 'text-slate-600 dark:text-slate-200'
                : 'text-amber-400/90'
            }`}
          >
            {algorithmName}
          </span>
        )}
      </div>

      {isUltra && regimeLabel && (
        <div className="mb-4 px-3.5 py-2 rounded-xl bg-card/75 border border-slate-300/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-main">
            현재 회차 국면 판별: {regimeLabel}
          </span>
          <span className="text-[0.68rem] text-dim">
            독립시행 통계 탐색 참고 지표 · 당첨 보장 아님
          </span>
        </div>
      )}

      {/* Main Grid: Connectivity Gauge + Top 3 Co-occurrence Pairs */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
        {/* Connectivity Score Index */}
        <div className="md:col-span-5 rounded-xl bg-card/80 border border-glass-border p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
            <span className="text-xs font-bold text-muted whitespace-nowrap">
              조합 내부 연결강도 지수
            </span>
            <span className="text-[0.68rem] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-400/30 whitespace-nowrap">
              동반출현 PMI·Lift 기반
            </span>
          </div>
          <div className="flex items-baseline gap-2 my-1">
            <span
              className={`font-display text-3xl font-black ${
                isUltra
                  ? 'text-slate-700 dark:text-slate-100'
                  : 'text-amber-400'
              }`}
            >
              {score}
            </span>
            <span className="text-xs font-bold text-dim whitespace-nowrap">
              / 100
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface overflow-hidden border border-glass-border my-2">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isUltra
                  ? 'ultra-premium-progress'
                  : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300'
              }`}
              style={{ width: `${score}%` }}
            />
          </div>
          <p className="text-[0.7rem] text-dim m-0 leading-relaxed break-keep">
            선택된 6개 번호(15개 쌍)의 과거 시간감쇠 동반출현 상호정보량(PMI)
            응집도를 0~100 척도로 정규화한 수치입니다.
          </p>
        </div>

        {/* Top 3 Connected Number Pairs */}
        <div className="md:col-span-7 rounded-xl bg-card/80 border border-glass-border p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-3">
              <span className="text-xs font-bold text-muted whitespace-nowrap">
                핵심 연결 번호 쌍 Top 3
              </span>
              <span className="text-[0.68rem] text-dim whitespace-nowrap">
                시너지 강도 (Lift 배율)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {topPairs.map((item, idx) => (
                <div
                  key={`${item.pair[0]}-${item.pair[1]}-${idx}`}
                  className="rounded-xl bg-surface/70 border border-glass-border p-2.5 flex flex-col items-center justify-center gap-2"
                >
                  <div className="flex items-center gap-1.5">
                    <LottoBall number={item.pair[0]} size="sm" />
                    <div className="w-4 h-0.5 bg-gradient-to-r from-amber-400/80 to-yellow-300/80 rounded-full" />
                    <LottoBall number={item.pair[1]} size="sm" />
                  </div>
                  <span className="text-[0.72rem] font-extrabold text-amber-400 whitespace-nowrap">
                    시너지 {item.strength.toFixed(2)}x
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[0.7rem] text-dim m-0 leading-relaxed break-keep">
            시너지(x)는 두 번호가 우연히 함께 나올 확률 대비 실제 과거 회차에서
            동반 출현한 배율(Lift)과 관측 지지도를 결합한 수치입니다. 1.00x보다
            높을수록 서로 강하게 묶여 등장한 번호 쌍을 의미합니다.
          </p>
        </div>
      </div>

      {/* Algorithm-specific mathematical metrics with hover/tap tooltips */}
      {metricEntries.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
          {metricEntries.map(([key, value]) => {
            const meta = PREMIUM_METRIC_LABELS[key] || {
              label: key,
              unit: '',
              description:
                '해당 프리미엄 알고리즘의 수학적 연산 과정에서 산출된 내부 지표입니다.',
              guide: '해당 알고리즘의 조합 선정 근거를 수치로 나타냅니다.',
            };
            const valueText = `${
              typeof value === 'number' ? value.toFixed(2) : value
            }${meta.unit ? ` ${meta.unit}` : ''}`;
            return (
              <MetricTooltipPill
                key={key}
                label={meta.label}
                valueText={valueText}
                description={meta.description}
                guide={meta.guide}
              />
            );
          })}
        </div>
      )}

      {/* Mandatory Objective Disclaimer */}
      <div className="text-[0.68rem] text-dim flex items-start gap-1.5 pt-2 border-t border-amber-400/15">
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 mt-0.5 text-amber-400/80"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>
          본 분석 지표는 과거 당첨 번호의 통계적 연결 구조 및 수학적 에너지 함수
          계산 결과이며, 미래 추첨의 당첨을 보장하지 않습니다.
        </span>
      </div>
    </div>
  );
};
