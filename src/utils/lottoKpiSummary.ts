import { THEORETICAL_PARAMS } from './anomalyAnalysis';

export type KpiTone = 'emerald' | 'cyan' | 'sky' | 'amber' | 'rose' | 'purple';

export const LOTTO_KPI_THRESHOLDS = {
  sum: {
    lowMax: 95,
    highMin: 180,
    barMin: 60,
    barMax: 220,
    mean: THEORETICAL_PARAMS.sum.mean,
  },
  ac: {
    lowMax: 4,
    standardMin: 7,
    mean: THEORETICAL_PARAMS.ac.mean,
  },
} as const;

export interface SumKpiSummary {
  label: '초저합계' | '적정 구간' | '초고합계';
  tone: KpiTone;
  positionPct: number;
  normalStartPct: number;
  normalWidthPct: number;
}

export interface KpiBadgeSummary {
  label: string;
  tone: KpiTone;
}

export const KPI_TONE_BADGE_CLASSES: Record<KpiTone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-500',
  cyan: 'bg-primary-cyan/15 text-primary-cyan',
  sky: 'bg-sky-500/15 text-sky-500',
  amber: 'bg-amber-500/15 text-amber-500',
  rose: 'bg-rose-500/15 text-rose-500',
  purple: 'bg-primary-purple/15 text-primary-purple',
};

export const KPI_TONE_DOT_CLASSES: Record<KpiTone, string> = {
  emerald: 'bg-emerald-500',
  cyan: 'bg-primary-cyan',
  sky: 'bg-sky-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  purple: 'bg-primary-purple',
};

function clampPct(value: number, min: number, max: number): number {
  const ratio = ((value - min) / (max - min)) * 100;
  return Math.max(2, Math.min(98, Math.round(ratio * 10) / 10));
}

export function getSumKpiSummary(sum: number): SumKpiSummary {
  const { lowMax, highMin, barMin, barMax } = LOTTO_KPI_THRESHOLDS.sum;
  const normalStartPct = clampPct(lowMax + 1, barMin, barMax);
  const normalEndPct = clampPct(highMin - 1, barMin, barMax);
  const positionPct = clampPct(sum, barMin, barMax);

  if (sum <= lowMax) {
    return {
      label: '초저합계',
      tone: 'sky',
      positionPct,
      normalStartPct,
      normalWidthPct: normalEndPct - normalStartPct,
    };
  }
  if (sum >= highMin) {
    return {
      label: '초고합계',
      tone: 'rose',
      positionPct,
      normalStartPct,
      normalWidthPct: normalEndPct - normalStartPct,
    };
  }
  return {
    label: '적정 구간',
    tone: 'emerald',
    positionPct,
    normalStartPct,
    normalWidthPct: normalEndPct - normalStartPct,
  };
}

export function getAcKpiSummary(ac: number): KpiBadgeSummary {
  if (ac <= LOTTO_KPI_THRESHOLDS.ac.lowMax) {
    return { label: '저복잡도', tone: 'amber' };
  }
  if (ac >= LOTTO_KPI_THRESHOLDS.ac.standardMin) {
    return { label: '표준 복잡도', tone: 'emerald' };
  }
  return { label: '보통', tone: 'cyan' };
}

export function getOddEvenKpiSummary(
  odd: number,
  even: number,
): KpiBadgeSummary {
  const diff = Math.abs(odd - even);
  if (diff === 6) {
    return { label: '극단 편중', tone: 'purple' };
  }
  if (diff >= 4) {
    return { label: '약간 편중', tone: 'amber' };
  }
  return { label: '균형', tone: 'emerald' };
}
