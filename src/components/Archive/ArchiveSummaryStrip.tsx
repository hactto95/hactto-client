import React, { useMemo, useState } from 'react';
import type { ArchiveItemSummary } from '../../types/archive';

const PRIZE_ESTIMATE_BY_RANK: Record<number, number> = {
  1: 2_000_000_000,
  2: 50_000_000,
  3: 1_500_000,
  4: 50_000,
  5: 5_000,
};

interface ArchiveSummaryStripProps {
  items: ArchiveItemSummary[];
  onFilterEpisode?: (episode: number) => void;
}

export const ArchiveSummaryStrip: React.FC<ArchiveSummaryStripProps> = ({
  items,
  onFilterEpisode,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const summary = useMemo(() => {
    let generatedCount = 0;
    let analyzedCount = 0;
    let scannedCount = 0;
    let pendingCount = 0;
    let totalWins = 0;
    let bestRank: number | null = null;
    let estimatedPrizeTotal = 0;
    const rankCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    let latestDrawnEpisode = 0;

    for (const item of items) {
      if (item.itemType === 'ALGORITHM') generatedCount += 1;
      else if (item.isScanned) scannedCount += 1;
      else analyzedCount += 1;

      if (!item.matchResult) {
        pendingCount += 1;
        continue;
      }

      if (item.episode > latestDrawnEpisode) {
        latestDrawnEpisode = item.episode;
      }

      const rank = item.matchResult.rank;
      if (rank >= 1 && rank <= 5) {
        totalWins += 1;
        rankCounts[rank] = (rankCounts[rank] || 0) + 1;
        estimatedPrizeTotal += PRIZE_ESTIMATE_BY_RANK[rank] ?? 0;
        if (bestRank === null || rank < bestRank) {
          bestRank = rank;
        }
      }
    }

    let latestDrawn: {
      episode: number;
      gameCount: number;
      winCount: number;
      bestRank: number | null;
    } | null = null;

    if (latestDrawnEpisode > 0) {
      const latestItems = items.filter(
        (i) => i.episode === latestDrawnEpisode && i.matchResult !== null,
      );
      let winCount = 0;
      let latestBestRank: number | null = null;
      for (const it of latestItems) {
        const r = it.matchResult?.rank ?? 0;
        if (r >= 1 && r <= 5) {
          winCount += 1;
          if (latestBestRank === null || r < latestBestRank) {
            latestBestRank = r;
          }
        }
      }
      latestDrawn = {
        episode: latestDrawnEpisode,
        gameCount: latestItems.length,
        winCount,
        bestRank: latestBestRank,
      };
    }

    return {
      totalGames: items.length,
      generatedCount,
      analyzedCount,
      scannedCount,
      pendingCount,
      totalWins,
      bestRank,
      estimatedPrizeTotal,
      rankCounts,
      latestDrawn,
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <div className="mb-4 rounded-2xl border border-glass-border bg-card/85 p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-primary-cyan/12 text-primary-cyan">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
            </svg>
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-main">
            내 로또 자동 채점 & 기록 요약
          </span>
          {summary.pendingCount > 0 && (
            <span className="rounded-full bg-primary-purple/12 px-2 py-0.5 text-[0.68rem] font-bold text-primary-purple whitespace-nowrap">
              추첨 대기 {summary.pendingCount}게임
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-[0.7rem] font-bold text-muted hover:text-main"
        >
          {collapsed ? '요약 펼치기' : '접기'}
        </button>
      </div>

      {!collapsed && (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Total Archived Games */}
          <div className="rounded-xl border border-glass-border bg-surface/75 p-3.5">
            <div className="text-[0.7rem] font-bold text-muted">
              총 보관 게임
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-extrabold text-main tabular-nums">
                {summary.totalGames.toLocaleString()}
              </span>
              <span className="text-xs text-dim">게임</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[0.68rem] text-dim">
              <span className="text-primary-cyan font-semibold">
                생성 {summary.generatedCount}
              </span>
              <span>·</span>
              <span className="text-primary-purple font-semibold">
                분석 {summary.analyzedCount}
              </span>
              <span>·</span>
              <span className="text-emerald-500 font-semibold">
                스캔 {summary.scannedCount}
              </span>
            </div>
          </div>

          {/* Card 2: Total Wins & Rank Badges */}
          <div className="rounded-xl border border-glass-border bg-surface/75 p-3.5">
            <div className="text-[0.7rem] font-bold text-muted">
              누적 당첨 횟수
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-extrabold text-primary-cyan tabular-nums">
                {summary.totalWins.toLocaleString()}
              </span>
              <span className="text-xs text-dim">회 당첨</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {[1, 2, 3, 4, 5].map((r) =>
                summary.rankCounts[r] > 0 ? (
                  <span
                    key={r}
                    className={`rounded-md px-1.5 py-0.5 text-[0.65rem] font-bold ${
                      r <= 3
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-primary-cyan/12 text-primary-cyan'
                    }`}
                  >
                    {r}등 {summary.rankCounts[r]}
                  </span>
                ) : null,
              )}
              {summary.totalWins === 0 && (
                <span className="text-[0.68rem] text-dim">
                  아직 당첨 기록이 없습니다
                </span>
              )}
            </div>
          </div>

          {/* Card 3: Best Rank & Estimated Prize */}
          <div className="rounded-xl border border-glass-border bg-surface/75 p-3.5">
            <div className="text-[0.7rem] font-bold text-muted">
              최고 기록 · 추정 누적 당첨금
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-xl font-extrabold text-amber-500 tabular-nums">
                {summary.estimatedPrizeTotal > 0
                  ? `${summary.estimatedPrizeTotal.toLocaleString()}원`
                  : '0원'}
              </span>
            </div>
            <div className="mt-1.5 text-[0.68rem] text-dim">
              {summary.bestRank
                ? `역대 최고 ${summary.bestRank}등 달성 (등수별 평균 당첨금 기준)`
                : '추첨 결과가 발표되면 자동으로 채점됩니다'}
            </div>
          </div>

          {/* Card 4: Latest Drawn Episode Check */}
          <div className="rounded-xl border border-primary-cyan/25 bg-primary-cyan/5 p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.7rem] font-bold text-primary-cyan">
                  최근 추첨 자동 채점
                </span>
                {summary.latestDrawn && onFilterEpisode && (
                  <button
                    type="button"
                    onClick={() =>
                      onFilterEpisode(summary.latestDrawn!.episode)
                    }
                    className="cursor-pointer border-none bg-transparent p-0 text-[0.68rem] font-bold text-primary-cyan underline"
                  >
                    해당 회차 보기
                  </button>
                )}
              </div>
              {summary.latestDrawn ? (
                <>
                  <div className="mt-1 text-base font-extrabold text-main">
                    제 {summary.latestDrawn.episode}회 ·{' '}
                    {summary.latestDrawn.winCount > 0 ? (
                      <span className="text-emerald-500">
                        {summary.latestDrawn.winCount}게임 당첨 (최고{' '}
                        {summary.latestDrawn.bestRank}등)
                      </span>
                    ) : (
                      <span className="text-muted">
                        {summary.latestDrawn.gameCount}게임 채점 완료
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[0.68rem] text-dim">
                    총 {summary.latestDrawn.gameCount}게임 중{' '}
                    {summary.latestDrawn.winCount}게임 당첨
                  </div>
                </>
              ) : (
                <div className="mt-2 text-xs text-dim">
                  아직 추첨이 완료된 보관 기록이 없습니다.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
