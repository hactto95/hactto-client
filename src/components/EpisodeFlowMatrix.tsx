import { useMemo } from 'react';
import type { EpisodeAnomalyResult } from '../utils/anomalyAnalysis';
import type {
  CorrelatedEpisodeItem,
  CorrelationSummary,
  PairCorrelation,
} from '../utils/episodeCorrelation';
import { LottoBalls } from './LottoBall';
import type { LottoBallHighlightRole } from './LottoBall';

interface EpisodeFlowMatrixProps {
  items: CorrelatedEpisodeItem[];
  summary: CorrelationSummary;
  anomalyMap: Map<number, EpisodeAnomalyResult>;
  onSelectEpisode: (episode: number) => void;
}

const ALL_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

function buildHighlightRoles(
  correlation: PairCorrelation | null,
): Record<number, LottoBallHighlightRole> | undefined {
  if (!correlation) return undefined;
  const roles: Record<number, LottoBallHighlightRole> = {};
  for (const n of correlation.neighborNumbers) {
    roles[n] = 'neighbor';
  }
  for (const n of correlation.bonusCarryoverNumbers) {
    roles[n] = 'bonus-carryover';
  }
  for (const n of correlation.carryoverNumbers) {
    roles[n] = 'carryover';
  }
  return Object.keys(roles).length > 0 ? roles : undefined;
}

function getDecadeHeaderClass(num: number): string {
  if (num <= 9) return 'text-amber-600 dark:text-amber-400';
  if (num <= 19) return 'text-sky-600 dark:text-sky-400';
  if (num <= 29) return 'text-rose-600 dark:text-rose-400';
  if (num <= 39) return 'text-slate-600 dark:text-slate-300';
  return 'text-emerald-600 dark:text-emerald-400';
}

function getDecadeCellDotClass(num: number): string {
  if (num <= 9) return 'bg-amber-400 text-slate-950';
  if (num <= 19) return 'bg-sky-500 text-white';
  if (num <= 29) return 'bg-rose-500 text-white';
  if (num <= 39) return 'bg-slate-500 text-white';
  return 'bg-emerald-500 text-white';
}

export function EpisodeFlowMatrix({
  items,
  summary,
  anomalyMap,
  onSelectEpisode,
}: EpisodeFlowMatrixProps) {
  const gridRows = useMemo(() => {
    const sliced = items.slice(0, 15);
    return sliced.map((item) => ({
      item,
      mainSet: new Set(item.mainNumbers),
    }));
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="py-16 text-center text-sm text-dim">
        표시할 회차 데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 p-3.5 sm:p-6">
      {/* Correlation Summary Bar (4 compact KPI tiles) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div className="rounded-2xl border border-glass-border bg-surface p-3.5">
          <div className="text-[11px] font-semibold text-dim">평균 이월수</div>
          <div className="mt-1 font-display text-lg font-extrabold text-primary-cyan sm:text-xl">
            {summary.avgCarryover.toFixed(2)}
            <span className="ml-0.5 text-xs font-semibold text-muted">개</span>
          </div>
          <div className="mt-0.5 text-[11px] text-dim">
            비교 {summary.episodeCount}회 기준
          </div>
        </div>

        <div className="rounded-2xl border border-glass-border bg-surface p-3.5">
          <div className="text-[11px] font-semibold text-dim">이월 출현율</div>
          <div className="mt-1 font-display text-lg font-extrabold text-main sm:text-xl">
            {summary.carryoverHitRate.toFixed(1)}
            <span className="ml-0.5 text-xs font-semibold text-muted">%</span>
          </div>
          <div className="mt-0.5 text-[11px] text-dim">1개 이상 이월 회차</div>
        </div>

        <div className="rounded-2xl border border-glass-border bg-surface p-3.5">
          <div className="text-[11px] font-semibold text-dim">
            평균 이웃수 (±1)
          </div>
          <div className="mt-1 font-display text-lg font-extrabold text-amber-600 dark:text-amber-400 sm:text-xl">
            {summary.avgNeighbor.toFixed(2)}
            <span className="ml-0.5 text-xs font-semibold text-muted">개</span>
          </div>
          <div className="mt-0.5 text-[11px] text-dim">
            평균 |Δ합계| {summary.avgAbsSumDelta.toFixed(1)}
          </div>
        </div>

        <div className="rounded-2xl border border-glass-border bg-surface p-3.5">
          <div className="text-[11px] font-semibold text-dim">
            최장 연속 이월
          </div>
          <div className="mt-1 font-display text-lg font-extrabold text-purple-600 dark:text-purple-400 sm:text-xl">
            {summary.maxStreakNumber !== null && summary.maxStreakLength >= 2
              ? `${summary.maxStreakNumber}번 ${summary.maxStreakLength}연속`
              : '없음'}
          </div>
          <div className="mt-0.5 text-[11px] text-dim">선택 구간 내 최장</div>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-glass-border bg-surface/60 px-3.5 py-2.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full ring-2 ring-primary-cyan ring-offset-1 ring-offset-card" />
          이월수 (본번호)
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full ring-2 ring-purple-400 ring-offset-1 ring-offset-card" />
          보너스 이월
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full ring-2 ring-amber-400/80 ring-offset-1 ring-offset-card" />
          이웃수 (±1)
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="rounded-md border border-rose-500/30 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
            심각 이상
          </span>
          <span className="rounded-md border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
            주의
          </span>
          이상 회차 배지
        </span>
      </div>

      {/* 1~45 Multi-Episode Presence Grid (Latest 15 Episodes) */}
      <div className="rounded-2xl border border-glass-border bg-surface/40 p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-main">
              1~45 번호 출현 및 연속 이월 매트릭스 (최근 {gridRows.length}회)
            </h3>
            <p className="text-[11px] text-dim">
              세로로 이어진 시안(파랑) 연결선은 2회 이상 연속 출현한 이월수
              체인입니다.
            </p>
          </div>
          <span className="text-[11px] text-dim sm:hidden">
            ← 좌우로 스크롤하세요 →
          </span>
        </div>

        <div className="overflow-x-auto pb-1">
          <table className="w-max min-w-full border-collapse text-center">
            <thead>
              <tr className="border-b border-glass-border">
                <th className="sticky left-0 z-10 bg-card px-2 py-1.5 text-left text-[11px] font-bold text-muted">
                  회차
                </th>
                {ALL_NUMBERS.map((num) => (
                  <th
                    key={num}
                    className={`w-[24px] min-w-[24px] py-1.5 text-[10px] font-bold tabular-nums ${getDecadeHeaderClass(num)} ${
                      num % 10 === 0 ? 'border-l border-glass-border' : ''
                    }`}
                  >
                    {num}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gridRows.map(({ item, mainSet }, rowIdx) => {
                const anomaly = anomalyMap.get(item.episode);
                return (
                  <tr
                    key={item.episode}
                    onClick={() => onSelectEpisode(item.episode)}
                    className="cursor-pointer border-b border-glass-border/60 transition-colors hover:bg-surface-hover"
                  >
                    <td className="sticky left-0 z-10 whitespace-nowrap bg-card px-2 py-1.5 text-left font-display text-[11px] font-bold text-main">
                      <span>{item.episode}회</span>
                      {anomaly && anomaly.severity !== 'NORMAL' && (
                        <span
                          className={`ml-1 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                            anomaly.severity === 'EXTREME'
                              ? 'bg-rose-500'
                              : 'bg-amber-500'
                          }`}
                          title={
                            anomaly.severity === 'EXTREME'
                              ? '심각 이상 회차'
                              : '주의 회차'
                          }
                        />
                      )}
                    </td>
                    {ALL_NUMBERS.map((num) => {
                      const isDrawn = mainSet.has(num);
                      const isBonus = item.bonusNumber === num;
                      const streak = item.carryoverStreaks[num] ?? 0;
                      const hasAbove =
                        rowIdx > 0 && gridRows[rowIdx - 1].mainSet.has(num);
                      const hasBelow =
                        rowIdx < gridRows.length - 1 &&
                        gridRows[rowIdx + 1].mainSet.has(num);
                      const isInStreak =
                        isDrawn && (streak >= 2 || hasAbove || hasBelow);

                      return (
                        <td
                          key={num}
                          className={`relative h-7 w-[24px] min-w-[24px] p-0 ${
                            num % 10 === 0 ? 'border-l border-glass-border' : ''
                          }`}
                        >
                          {isDrawn && hasAbove && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-0 left-1/2 h-1/2 w-[2px] -translate-x-1/2 bg-primary-cyan/80"
                            />
                          )}
                          {isDrawn && hasBelow && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-0 left-1/2 h-1/2 w-[2px] -translate-x-1/2 bg-primary-cyan/80"
                            />
                          )}
                          {isDrawn ? (
                            <span
                              title={
                                streak >= 2
                                  ? `제 ${item.episode}회 · ${num}번 (${streak}연속 이월)`
                                  : `제 ${item.episode}회 · ${num}번`
                              }
                              className={`relative z-1 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-[9px] font-extrabold tabular-nums ${getDecadeCellDotClass(num)} ${
                                isInStreak
                                  ? 'ring-2 ring-primary-cyan ring-offset-1 ring-offset-card'
                                  : ''
                              }`}
                            >
                              {num}
                            </span>
                          ) : isBonus ? (
                            <span
                              title={`제 ${item.episode}회 · 보너스 ${num}번`}
                              className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-purple-400/70 bg-purple-500/15 text-[8px] font-bold text-purple-600 dark:text-purple-300"
                            >
                              B
                            </span>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pairwise Flow Rows */}
      <div className="divide-y divide-glass-border overflow-hidden rounded-2xl border border-glass-border bg-card">
        {items.map((item) => {
          const anomaly = anomalyMap.get(item.episode);
          const corr = item.correlation;
          const highlightRoles = buildHighlightRoles(corr);
          const activeStreaks = Object.entries(item.carryoverStreaks)
            .filter(([, len]) => len >= 2)
            .sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]));

          return (
            <div
              key={item.episode}
              onClick={() => onSelectEpisode(item.episode)}
              className="flex cursor-pointer flex-col gap-3 px-3.5 py-3.5 transition-colors hover:bg-surface sm:px-5 sm:py-4"
            >
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex min-w-[82px] shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-primary-cyan/10 px-3 py-1 font-display text-sm font-extrabold text-primary-cyan">
                    제 {item.episode}회
                  </span>
                  {anomaly && anomaly.severity === 'EXTREME' && (
                    <span className="rounded-lg border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                      심각 이상
                    </span>
                  )}
                  {anomaly && anomaly.severity === 'CAUTION' && (
                    <span className="rounded-lg border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                      주의
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 lg:justify-end">
                  <LottoBalls
                    numbers={item.numbers}
                    highlightRoles={highlightRoles}
                    disableTooltip
                  />
                  <span className="hidden shrink-0 whitespace-nowrap text-xs font-semibold text-muted sm:inline-block">
                    상세 →
                  </span>
                </div>
              </div>

              {/* Compact Correlation Chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {corr ? (
                  <>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-bold ${
                        corr.overlapCount > 0
                          ? 'border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan'
                          : 'border-glass-border bg-surface text-dim'
                      }`}
                    >
                      이월 {corr.overlapCount}
                    </span>

                    {corr.bonusCarryoverNumbers.length > 0 && (
                      <span className="rounded-md border border-purple-500/30 bg-purple-500/15 px-2 py-0.5 font-bold text-purple-600 dark:text-purple-300">
                        보너스이월 {corr.bonusCarryoverNumbers.join(', ')}
                      </span>
                    )}

                    <span
                      className={`rounded-md border px-2 py-0.5 font-bold ${
                        corr.neighborNumbers.length > 0
                          ? 'border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                          : 'border-glass-border bg-surface text-dim'
                      }`}
                    >
                      이웃 {corr.neighborNumbers.length}
                    </span>

                    <span
                      className={`rounded-md border px-2 py-0.5 font-bold tabular-nums ${
                        corr.sumDelta > 0
                          ? 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                          : corr.sumDelta < 0
                            ? 'border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                            : 'border-glass-border bg-surface text-dim'
                      }`}
                    >
                      Δ합계{' '}
                      {corr.sumDelta > 0 ? `+${corr.sumDelta}` : corr.sumDelta}
                    </span>

                    {activeStreaks.map(([numStr, len]) => (
                      <span
                        key={numStr}
                        className="rounded-md border border-primary-cyan/40 bg-primary-cyan/15 px-2 py-0.5 font-extrabold text-primary-cyan"
                      >
                        {numStr}번 {len}연속
                      </span>
                    ))}
                  </>
                ) : (
                  <span className="rounded-md border border-glass-border bg-surface px-2 py-0.5 font-medium text-dim">
                    최초 회차 (직전 비교 없음)
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default EpisodeFlowMatrix;
