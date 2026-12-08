import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  type AlgorithmOverviewItem,
  CHART_SERIES_COLORS,
} from '../../utils/statsUtils';
import { MetricTooltip } from './MetricTooltip';

export type HistoryPeriod = 10 | 20 | 50;

interface StatsTrendChartProps {
  mergedChartData: Record<string, number | string | null>[];
  comparedAlgorithms: string[];
  overviewMap: Record<string, AlgorithmOverviewItem>;
  historyPeriod: HistoryPeriod;
  showMA5: boolean;
  historyLoading: boolean;
  getDisplayName: (algoCode: string) => string;
  onChangePeriod: (period: HistoryPeriod) => void;
  onToggleMA5: () => void;
  onToggleAlgorithm: (algoCode: string) => void;
  onPromotePrimary: (algoCode: string) => void;
  onPointClick: (episode: number, algorithm: string) => void;
}

export function StatsTrendChart({
  mergedChartData,
  comparedAlgorithms,
  overviewMap,
  historyPeriod,
  showMA5,
  historyLoading,
  getDisplayName,
  onChangePeriod,
  onToggleMA5,
  onToggleAlgorithm,
  onPromotePrimary,
  onPointClick,
}: StatsTrendChartProps) {
  const primaryAlgo = comparedAlgorithms[0];
  const primaryName = primaryAlgo ? getDisplayName(primaryAlgo) : '';

  return (
    <section className="bento-card flex flex-col p-4 sm:p-5">
      {/* Chart Header + Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-main sm:text-lg">
              회차별 신뢰도 시계열 비교
            </h2>
            <MetricTooltip
              title="회차별 신뢰도 시계열 비교"
              description="선택한 알고리즘들의 회차별 평균 분석 점수(%) 추이를 겹쳐서 비교합니다. 차트의 회차 포인트를 클릭하면 '기준(1번)' 알고리즘의 해당 회차 최고 점수 조합을 상세히 볼 수 있습니다."
            />
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {primaryName ? (
              <>
                포인트 클릭 시{' '}
                <strong className="text-main">{primaryName}</strong> (기준)의
                해당 회차 최고 조합을 확인합니다.
              </>
            ) : (
              '비교할 알고리즘을 선택하면 회차별 추이가 표시됩니다.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* MA5 Toggle Pill with integrated '?' Tooltip */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
              showMA5
                ? 'border-primary-cyan/45 bg-primary-cyan/12 text-primary-cyan'
                : 'border-glass-border bg-surface text-muted hover:text-main'
            }`}
          >
            <button
              type="button"
              onClick={onToggleMA5}
              aria-pressed={showMA5}
              className="inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-inherit"
            >
              <span className="inline-block h-0.5 w-3 border-t-2 border-dashed border-current" />
              <span>MA5 추세선</span>
            </button>
            <MetricTooltip
              title="MA5 (5회 이동평균선)"
              description={
                primaryName
                  ? `현재 기준 알고리즘(${primaryName})의 최근 5회차 점수 평균을 이어 그린 점선 추세선입니다. 단기 변동(노이즈)을 완화해 상승·하락 흐름을 쉽게 파악할 수 있습니다.`
                  : '기준 알고리즘의 최근 5회차 점수 평균을 이어 그린 추세선입니다.'
              }
              align="right"
              variant="inline"
            />
          </div>

          {/* Period Selector */}
          <div
            role="group"
            aria-label="조회 회차 기간"
            className="inline-flex rounded-xl border border-glass-border bg-surface p-0.5"
          >
            {([10, 20, 50] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onChangePeriod(p)}
                aria-pressed={historyPeriod === p}
                className={`cursor-pointer rounded-lg border-none px-2.5 py-1 text-xs font-bold transition-all ${
                  historyPeriod === p
                    ? 'bg-card text-primary-cyan shadow-xs'
                    : 'bg-transparent text-muted hover:text-main'
                }`}
              >
                최근 {p}회
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Algorithms Summary Bar (Clear 1-second visual recognition, zero text clipping) */}
      {comparedAlgorithms.length > 0 && (
        <div
          className={`mt-3.5 grid grid-cols-1 gap-2 ${
            comparedAlgorithms.length === 1
              ? ''
              : comparedAlgorithms.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 2xl:grid-cols-3'
          }`}
        >
          {comparedAlgorithms.map((algo, idx) => {
            const color = CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length];
            const isPrimary = idx === 0;
            const stat = overviewMap[algo];

            return (
              <div
                key={algo}
                style={{
                  borderColor: `${color}75`,
                  backgroundColor: `${color}12`,
                  boxShadow: `inset 4px 0 0 0 ${color}`,
                }}
                className="flex flex-col justify-between gap-1.5 rounded-xl border px-3 py-2.5 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-[0.62rem] font-extrabold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {isPrimary ? '기준' : `비교${idx}`}
                    </span>
                    {stat && (
                      <div className="flex items-center gap-1.5 font-mono text-[0.7rem] tabular-nums">
                        <span className="font-bold text-main">
                          평균 {stat.average.toFixed(1)}%
                        </span>
                        <span
                          className={
                            stat.momentum > 0
                              ? 'text-emerald-500'
                              : stat.momentum < 0
                                ? 'text-rose-500'
                                : 'text-muted'
                          }
                        >
                          {stat.momentum >= 0 ? '+' : ''}
                          {stat.momentum.toFixed(1)}%p
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => onPromotePrimary(algo)}
                        title="기준 알고리즘으로 전환"
                        className="cursor-pointer rounded-md border border-glass-border bg-card/90 px-1.5 py-0.5 text-[0.64rem] font-bold text-muted transition-colors hover:border-primary-cyan/50 hover:text-primary-cyan"
                      >
                        기준으로
                      </button>
                    )}
                    {comparedAlgorithms.length > 1 && (
                      <button
                        type="button"
                        aria-label={`${getDisplayName(algo)} 비교 해제`}
                        onClick={() => onToggleAlgorithm(algo)}
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-md border border-transparent text-xs font-bold text-muted transition-colors hover:border-glass-border hover:bg-card hover:text-main"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-xs leading-snug font-bold break-keep text-main">
                  {getDisplayName(algo)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Chart Area */}
      <div className="mt-4 h-[300px] w-full sm:h-[360px]">
        {historyLoading ? (
          <div className="flex h-full items-center justify-center gap-2 text-sm text-muted">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-cyan/20 border-t-primary-cyan" />
            <span>시계열 데이터를 불러오는 중...</span>
          </div>
        ) : mergedChartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            표시할 회차 히스토리 데이터가 없습니다.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={mergedChartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
              onClick={(state) => {
                const idx =
                  typeof state?.activeTooltipIndex === 'number'
                    ? state.activeTooltipIndex
                    : -1;
                const row = idx >= 0 ? mergedChartData[idx] : undefined;
                if (row && typeof row.episode === 'number' && primaryAlgo) {
                  onPointClick(row.episode, primaryAlgo);
                }
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-subtle, rgba(148,163,184,0.18))"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                tickLine={false}
                axisLine={false}
                minTickGap={18}
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  return (
                    <div className="rounded-xl border border-glass-border bg-card/98 p-3 text-xs shadow-xl backdrop-blur-md">
                      <div className="mb-1.5 font-mono font-bold text-main">
                        {label}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {payload.map((entry) => {
                          const key = String(entry.dataKey);
                          const isMA5 = key === '__ma5';
                          const seriesIdx = isMA5
                            ? -1
                            : comparedAlgorithms.indexOf(key);
                          return (
                            <div
                              key={key}
                              className="flex items-center justify-between gap-4"
                            >
                              <span className="flex items-center gap-1.5 text-muted">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: entry.color }}
                                />
                                {isMA5 ? (
                                  <span>{primaryName} (MA5)</span>
                                ) : (
                                  <>
                                    {seriesIdx === 0 && (
                                      <span className="rounded bg-primary-cyan/15 px-1 text-[0.62rem] font-bold text-primary-cyan">
                                        기준
                                      </span>
                                    )}
                                    <span className="font-medium text-main">
                                      {getDisplayName(key)}
                                    </span>
                                  </>
                                )}
                              </span>
                              <span className="font-mono font-bold text-main tabular-nums">
                                {typeof entry.value === 'number'
                                  ? `${entry.value.toFixed(2)}%`
                                  : '-'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      {primaryName && (
                        <div className="mt-2 border-t border-glass-border pt-1.5 text-[0.68rem] font-medium text-primary-cyan">
                          클릭하여 {primaryName} 최고 조합 상세 보기
                        </div>
                      )}
                    </div>
                  );
                }}
              />

              {comparedAlgorithms.map((algo, idx) => (
                <Line
                  key={algo}
                  type="monotone"
                  dataKey={algo}
                  stroke={CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length]}
                  strokeWidth={idx === 0 ? 3 : 2}
                  strokeOpacity={idx === 0 ? 1 : 0.85}
                  dot={{ r: idx === 0 ? 3.5 : 2.5, strokeWidth: 0 }}
                  activeDot={{ r: idx === 0 ? 6.5 : 5, cursor: 'pointer' }}
                  connectNulls
                />
              ))}

              {showMA5 && comparedAlgorithms.length > 0 && (
                <Line
                  type="monotone"
                  dataKey="__ma5"
                  stroke="#94a3b8"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                  dot={false}
                  connectNulls
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
