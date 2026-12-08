import {
  type AlgorithmOverviewItem,
  CHART_SERIES_COLORS,
} from '../../utils/statsUtils';
import { MetricTooltip } from './MetricTooltip';

export interface StatsKpiSummary {
  topAvg: AlgorithmOverviewItem | null;
  topMomentum: AlgorithmOverviewItem | null;
  mostStable: AlgorithmOverviewItem | null;
  totalSamples: number;
}

interface StatsKpiStripProps {
  kpis: StatsKpiSummary;
  algorithmCount: number;
  comparedAlgorithms: string[];
  getDisplayName: (algoCode: string) => string;
  onFocusAlgorithm: (algoCode: string) => void;
}

export function StatsKpiStrip({
  kpis,
  algorithmCount,
  comparedAlgorithms,
  getDisplayName,
  onFocusAlgorithm,
}: StatsKpiStripProps) {
  const getSelectionBadge = (algoCode?: string) => {
    if (!algoCode) return null;
    const idx = comparedAlgorithms.indexOf(algoCode);
    if (idx === -1) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-glass-border bg-surface px-2 py-0.5 text-[0.65rem] font-semibold text-muted transition-colors group-hover:border-primary-cyan/40 group-hover:text-primary-cyan">
          차트 보기 →
        </span>
      );
    }
    const color = CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length];
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.65rem] font-bold"
        style={{
          backgroundColor: `${color}20`,
          color,
          border: `1px solid ${color}55`,
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        {idx === 0 ? '기준 선택됨' : '비교 선택됨'}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. 평균 신뢰도 1위 */}
      <div
        role={kpis.topAvg ? 'button' : undefined}
        tabIndex={kpis.topAvg ? 0 : undefined}
        onClick={() => kpis.topAvg && onFocusAlgorithm(kpis.topAvg.algorithm)}
        onKeyDown={(e) => {
          if (kpis.topAvg && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onFocusAlgorithm(kpis.topAvg.algorithm);
          }
        }}
        className={`group bento-card flex flex-col justify-between p-3.5 transition-all ${
          kpis.topAvg
            ? 'cursor-pointer hover:border-primary-cyan/45 hover:bg-surface-hover/40 focus-visible:outline-2 focus-visible:outline-primary-cyan'
            : ''
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-main">
                평균 신뢰도 1위
              </span>
              <MetricTooltip
                title="평균 신뢰도 1위"
                description="지금까지 집계된 전체 회차에서 예측 조합의 평균 분석 점수(%)가 가장 높은 알고리즘입니다. 수치가 높을수록 전반적인 통계 적합도가 우수합니다."
              />
            </div>
            {getSelectionBadge(kpis.topAvg?.algorithm)}
          </div>
          <p className="mt-0.5 text-[0.7rem] text-muted">
            전체 회차 평균 점수가 가장 높은 알고리즘
          </p>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-xl font-extrabold text-primary-cyan tabular-nums sm:text-2xl">
            {kpis.topAvg ? `${kpis.topAvg.average.toFixed(2)}%` : '-'}
          </span>
          <span className="truncate text-xs font-bold text-main">
            {kpis.topAvg
              ? getDisplayName(kpis.topAvg.algorithm)
              : '데이터 없음'}
          </span>
        </div>
      </div>

      {/* 2. 최근 10회 모멘텀 1위 */}
      <div
        role={kpis.topMomentum ? 'button' : undefined}
        tabIndex={kpis.topMomentum ? 0 : undefined}
        onClick={() =>
          kpis.topMomentum && onFocusAlgorithm(kpis.topMomentum.algorithm)
        }
        onKeyDown={(e) => {
          if (kpis.topMomentum && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onFocusAlgorithm(kpis.topMomentum.algorithm);
          }
        }}
        className={`group bento-card flex flex-col justify-between p-3.5 transition-all ${
          kpis.topMomentum
            ? 'cursor-pointer hover:border-emerald-500/45 hover:bg-surface-hover/40 focus-visible:outline-2 focus-visible:outline-primary-cyan'
            : ''
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-main">
                최근 10회 모멘텀 1위
              </span>
              <MetricTooltip
                title="최근 10회 모멘텀 (Δ%p)"
                description="최근 10회차 평균 점수에서 전체 누적 평균을 뺀 변화량(%p)입니다. 양수(+)가 클수록 최근 컨디션이 평소보다 강하게 상승 중임을 의미합니다."
              />
            </div>
            {getSelectionBadge(kpis.topMomentum?.algorithm)}
          </div>
          <p className="mt-0.5 text-[0.7rem] text-muted">
            평소 평균 대비 최근 10회 상승폭이 가장 큼
          </p>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span
            className={`font-mono text-xl font-extrabold tabular-nums sm:text-2xl ${
              kpis.topMomentum && kpis.topMomentum.momentum >= 0
                ? 'text-emerald-500'
                : 'text-rose-500'
            }`}
          >
            {kpis.topMomentum
              ? `${kpis.topMomentum.momentum >= 0 ? '+' : ''}${kpis.topMomentum.momentum.toFixed(2)}%p`
              : '-'}
          </span>
          <span className="truncate text-xs font-bold text-main">
            {kpis.topMomentum
              ? getDisplayName(kpis.topMomentum.algorithm)
              : '데이터 없음'}
          </span>
        </div>
      </div>

      {/* 3. 최고 안정성 (최저 σ) */}
      <div
        role={kpis.mostStable ? 'button' : undefined}
        tabIndex={kpis.mostStable ? 0 : undefined}
        onClick={() =>
          kpis.mostStable && onFocusAlgorithm(kpis.mostStable.algorithm)
        }
        onKeyDown={(e) => {
          if (kpis.mostStable && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onFocusAlgorithm(kpis.mostStable.algorithm);
          }
        }}
        className={`group bento-card flex flex-col justify-between p-3.5 transition-all ${
          kpis.mostStable
            ? 'cursor-pointer hover:border-primary-purple/45 hover:bg-surface-hover/40 focus-visible:outline-2 focus-visible:outline-primary-cyan'
            : ''
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-main">
                최고 안정성 (최저 σ)
              </span>
              <MetricTooltip
                title="안정성 (표준편차 σ)"
                description="회차별 점수가 평균에서 얼마나 크게 오르내리는지 나타내는 지표입니다. 값이 작을수록 기복 없이 매 회차 꾸준한 점수를 유지합니다."
              />
            </div>
            {getSelectionBadge(kpis.mostStable?.algorithm)}
          </div>
          <p className="mt-0.5 text-[0.7rem] text-muted">
            회차별 점수 흔들림(기복)이 가장 적음
          </p>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-xl font-extrabold text-primary-purple tabular-nums sm:text-2xl">
            {kpis.mostStable ? `±${kpis.mostStable.stdDev.toFixed(2)}` : '-'}
          </span>
          <span className="truncate text-xs font-bold text-main">
            {kpis.mostStable
              ? getDisplayName(kpis.mostStable.algorithm)
              : '데이터 없음'}
          </span>
        </div>
      </div>

      {/* 4. 총 누적 분석 샘플 */}
      <div className="bento-card flex flex-col justify-between p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-main">
                총 누적 분석 샘플
              </span>
              <MetricTooltip
                title="총 누적 분석 샘플"
                description="모든 활성 알고리즘이 생성해 실제 당첨번호와 대조·채점한 누적 예측 조합 수입니다. 표본이 많을수록 통계의 신뢰도가 높아집니다."
              />
            </div>
            <span className="inline-flex items-center rounded-full border border-glass-border bg-surface px-2 py-0.5 text-[0.65rem] font-semibold text-muted">
              {algorithmCount}종 집계
            </span>
          </div>
          <p className="mt-0.5 text-[0.7rem] text-muted">
            실제 당첨번호와 대조 검증된 누적 조합 수
          </p>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-xl font-extrabold text-main tabular-nums sm:text-2xl">
            {kpis.totalSamples.toLocaleString()}건
          </span>
          <span className="truncate text-[0.72rem] font-medium text-muted">
            활성 알고리즘 전체
          </span>
        </div>
      </div>
    </div>
  );
}
