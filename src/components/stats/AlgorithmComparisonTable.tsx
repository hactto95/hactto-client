import { ResponsiveContainer, LineChart, Line } from 'recharts';
import {
  type AlgorithmOverviewItem,
  CHART_SERIES_COLORS,
} from '../../utils/statsUtils';
import { type AlgorithmTier } from '../../utils';
import { CrownIcon, UltraBadgeIcon } from '../Archive/ArchiveIcons';
import { MetricTooltip } from './MetricTooltip';

export type StatsSortKey =
  | 'average'
  | 'recentAverage'
  | 'momentum'
  | 'stdDev'
  | 'bestScore'
  | 'highScoreRate'
  | 'sampleCount';

interface AlgorithmComparisonTableProps {
  rows: AlgorithmOverviewItem[];
  comparedAlgorithms: string[];
  sortKey: StatsSortKey;
  sortDir: 'asc' | 'desc';
  getDisplayName: (algoCode: string) => string;
  getAlgoTier: (algoCode: string) => AlgorithmTier;
  onSort: (key: StatsSortKey) => void;
  onToggleAlgorithm: (algoCode: string) => void;
}

const COLUMN_META: Record<
  StatsSortKey,
  { label: string; tooltipTitle: string; tooltipDesc: string }
> = {
  average: {
    label: '전체 평균',
    tooltipTitle: '전체 평균 신뢰도 (%)',
    tooltipDesc:
      '집계된 모든 회차에서 해당 알고리즘이 기록한 평균 분석 점수입니다.',
  },
  recentAverage: {
    label: '최근 10회',
    tooltipTitle: '최근 10회 평균 (%)',
    tooltipDesc:
      '가장 최근 10개 회차만의 평균 점수입니다. 단기 추세를 파악하는 데 유용합니다.',
  },
  momentum: {
    label: '모멘텀(Δ)',
    tooltipTitle: '모멘텀 (최근 10회 - 전체 평균)',
    tooltipDesc:
      '최근 10회 평균이 전체 누적 평균보다 얼마나 높거나 낮은지(%p) 나타냅니다. 양수(+)면 최근 상승세입니다.',
  },
  stdDev: {
    label: '안정성(σ)',
    tooltipTitle: '안정성 (표준편차 σ)',
    tooltipDesc:
      '회차별 점수의 변동폭입니다. 값이 낮을수록 기복 없이 안정적인 점수를 냅니다.',
  },
  bestScore: {
    label: '최고점',
    tooltipTitle: '역대 최고 점수 (%)',
    tooltipDesc:
      '해당 알고리즘이 단일 회차에서 기록한 가장 높은 분석 신뢰도 점수입니다.',
  },
  highScoreRate: {
    label: '50점+ 비율',
    tooltipTitle: '50점 이상 달성 비율 (%)',
    tooltipDesc:
      '전체 예측 조합 중 신뢰도 점수 50% 이상을 기록한 고득점 조합의 비중입니다.',
  },
  sampleCount: {
    label: '샘플',
    tooltipTitle: '누적 분석 샘플 수',
    tooltipDesc:
      '실제 당첨번호와 대조해 채점이 완료된 누적 조합 건수입니다. 많을수록 통계 신뢰도가 높습니다.',
  },
};

const SORTABLE_COLUMNS: StatsSortKey[] = [
  'average',
  'recentAverage',
  'momentum',
  'stdDev',
  'bestScore',
  'highScoreRate',
  'sampleCount',
];

export function AlgorithmComparisonTable({
  rows,
  comparedAlgorithms,
  sortKey,
  sortDir,
  getDisplayName,
  getAlgoTier,
  onSort,
  onToggleAlgorithm,
}: AlgorithmComparisonTableProps) {
  const renderSortIndicator = (key: StatsSortKey) => {
    if (sortKey !== key) {
      return (
        <span aria-hidden="true" className="ml-0.5 text-[0.65rem] opacity-35">
          ↕
        </span>
      );
    }
    return (
      <span
        aria-hidden="true"
        className="ml-0.5 text-[0.65rem] text-primary-cyan"
      >
        {sortDir === 'desc' ? '↓' : '↑'}
      </span>
    );
  };

  return (
    <section className="bento-card overflow-hidden p-4 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-main sm:text-lg">
            알고리즘 성과 상세 비교표
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            행을 클릭해 상단 그래프에 바로 추가·해제할 수 있습니다. 각 지표의{' '}
            <span className="font-bold text-main">?</span> 버튼으로 상세 의미를
            확인하세요.
          </p>
        </div>
        <span className="rounded-lg border border-glass-border bg-surface px-2.5 py-1 font-mono text-[0.72rem] font-semibold text-muted">
          그래프 비교 중: {comparedAlgorithms.length} / 3
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          분석 가능한 알고리즘 통계가 아직 없습니다.
        </p>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="stats-table-caption"
          className="-mx-4 overflow-x-auto px-4 focus-visible:outline-2 focus-visible:outline-primary-cyan sm:mx-0 sm:px-0"
        >
          <table className="w-full min-w-[960px] border-collapse text-left text-xs sm:text-sm">
            <caption id="stats-table-caption" className="sr-only">
              알고리즘별 평균 신뢰도, 최근 10회 평균, 모멘텀, 안정성, 최고점,
              50점 이상 비율 및 샘플 수 비교표
            </caption>
            <thead>
              <tr className="border-b border-glass-border text-[0.72rem] font-bold whitespace-nowrap text-muted">
                <th
                  scope="col"
                  className="py-2.5 pr-3 pl-2.5 whitespace-nowrap"
                >
                  순위
                </th>
                <th scope="col" className="py-2.5 pr-3 whitespace-nowrap">
                  알고리즘
                </th>
                {SORTABLE_COLUMNS.map((key) => {
                  const meta = COLUMN_META[key];
                  const isSorted = sortKey === key;
                  return (
                    <th
                      key={key}
                      scope="col"
                      aria-sort={
                        isSorted
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                      className="px-2 py-2.5 text-right whitespace-nowrap"
                    >
                      <div className="inline-flex flex-nowrap items-center justify-end gap-1 whitespace-nowrap">
                        <button
                          type="button"
                          aria-description="정렬 가능"
                          onClick={() => onSort(key)}
                          className={`inline-flex min-h-6 shrink-0 cursor-pointer items-center border-none bg-transparent p-0 font-bold whitespace-nowrap transition-colors hover:text-main focus-visible:outline-2 focus-visible:outline-primary-cyan ${
                            isSorted ? 'text-main' : 'text-inherit'
                          }`}
                        >
                          <span>{meta.label}</span>
                          {renderSortIndicator(key)}
                        </button>
                        <MetricTooltip
                          title={meta.tooltipTitle}
                          description={meta.tooltipDesc}
                          align="right"
                        />
                      </div>
                    </th>
                  );
                })}
                <th
                  scope="col"
                  className="py-2.5 pl-3 text-right whitespace-nowrap"
                >
                  최근 12회 추이
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/60">
              {rows.map((row, idx) => {
                const selectedIdx = comparedAlgorithms.indexOf(row.algorithm);
                const isSelected = selectedIdx !== -1;
                const isPending =
                  row.sampleCount === 0 || row.episodeCount === 0;
                const tier = getAlgoTier(row.algorithm);
                const seriesColor = isSelected
                  ? CHART_SERIES_COLORS[
                      selectedIdx % CHART_SERIES_COLORS.length
                    ]
                  : '#06b6d4';

                return (
                  <tr
                    key={row.algorithm}
                    onClick={() => onToggleAlgorithm(row.algorithm)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: `${seriesColor}10`,
                            boxShadow: `inset 4px 0 0 0 ${seriesColor}`,
                          }
                        : undefined
                    }
                    className={`cursor-pointer transition-colors hover:bg-surface-hover/70 ${
                      isPending ? 'opacity-80' : ''
                    }`}
                  >
                    <td className="py-3 pr-3 pl-2.5 font-mono text-xs font-extrabold">
                      <span
                        className={`inline-flex w-8 justify-center rounded px-1.5 py-0.5 ${
                          isPending
                            ? 'bg-surface text-dim'
                            : idx === 0
                              ? 'border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : idx === 1
                                ? 'border border-slate-400/30 bg-slate-400/15 text-slate-600 dark:text-slate-300'
                                : idx === 2
                                  ? 'border border-orange-500/30 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                                  : 'bg-surface text-muted'
                        }`}
                      >
                        {isPending ? '-' : idx + 1}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[0.62rem] font-extrabold text-white"
                          style={{
                            backgroundColor: isSelected
                              ? seriesColor
                              : 'transparent',
                            border: isSelected
                              ? `1px solid ${seriesColor}`
                              : '1.5px solid var(--border-subtle, #64748b)',
                          }}
                        >
                          {isSelected ? '✓' : ''}
                        </span>
                        <span className="font-bold text-main">
                          {getDisplayName(row.algorithm)}
                        </span>
                        {tier === 'ULTRA_PREMIUM' && (
                          <span
                            title="U · PREMIUM"
                            aria-label="U · PREMIUM"
                            className="ultra-premium-badge-circle inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full"
                          >
                            <UltraBadgeIcon size={10} />
                          </span>
                        )}
                        {tier === 'PREMIUM' && (
                          <span
                            title="PREMIUM"
                            aria-label="PREMIUM"
                            className="inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-500"
                          >
                            <CrownIcon size={10} />
                          </span>
                        )}
                        {isPending && (
                          <span className="rounded-full border border-glass-border bg-surface px-2 py-0.5 text-[0.64rem] font-bold text-muted">
                            집계 예정
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-3 text-right font-mono font-bold text-main tabular-nums">
                      {isPending ? '-' : `${row.average.toFixed(2)}%`}
                    </td>
                    <td className="px-2 py-3 text-right font-mono font-semibold text-main tabular-nums">
                      {isPending ? '-' : `${row.recentAverage.toFixed(2)}%`}
                    </td>
                    <td className="px-2 py-3 text-right font-mono font-bold tabular-nums">
                      {isPending ? (
                        <span className="text-dim">-</span>
                      ) : (
                        <span
                          className={`inline-flex rounded px-1.5 py-0.5 text-[0.72rem] ${
                            row.momentum > 0
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              : row.momentum < 0
                                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                : 'bg-surface text-muted'
                          }`}
                        >
                          {row.momentum >= 0 ? '+' : ''}
                          {row.momentum.toFixed(2)}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-muted tabular-nums">
                      {isPending ? '-' : `±${row.stdDev.toFixed(2)}`}
                    </td>
                    <td className="px-2 py-3 text-right font-mono font-semibold text-primary-cyan tabular-nums">
                      {isPending ? '-' : `${row.bestScore.toFixed(1)}%`}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-muted tabular-nums">
                      {isPending ? '-' : `${row.highScoreRate.toFixed(1)}%`}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-muted tabular-nums">
                      {row.sampleCount.toLocaleString()}
                    </td>
                    <td className="py-2 pl-3">
                      <div className="ml-auto h-7 w-24">
                        {row.sparkline.length > 1 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={row.sparkline}>
                              <Line
                                type="monotone"
                                dataKey="score"
                                stroke={seriesColor}
                                strokeWidth={2}
                                dot={false}
                                isAnimationActive={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-end text-[0.7rem] text-dim">
                            -
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
