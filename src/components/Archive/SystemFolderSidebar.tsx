import React, { useMemo, useState } from 'react';
import {
  getItemAlgorithmKey,
  getItemRankKey,
  type ArchiveItemSummary,
} from '../../types/archive';
import {
  CalendarIcon,
  ChevronDownIcon,
  CpuIcon,
  CrownIcon,
  FilterSlidersIcon,
  HashIcon,
  TrophyIcon,
  UltraBadgeIcon,
} from './ArchiveIcons';
import { TruncatedTooltipText } from './TruncatedTooltipText';

export interface SystemFolderFilters {
  episode: number | null;
  year: number | null;
  rank: string | null; // '1'..'5' | 'NONE' | 'PENDING'
  algorithm: string | null; // algorithm.type | 'PERSONAL_NORMAL' | 'PERSONAL_PREMIUM'
}

interface SystemFolderSidebarProps {
  items: ArchiveItemSummary[];
  filters: SystemFolderFilters;
  onChange: (next: SystemFolderFilters) => void;
}

const RANK_OPTIONS: { id: string; label: string }[] = [
  { id: '1', label: '1등 당첨' },
  { id: '2', label: '2등 당첨' },
  { id: '3', label: '3등 당첨' },
  { id: '4', label: '4등 당첨' },
  { id: '5', label: '5등 당첨' },
  { id: 'NONE', label: '미당첨' },
  { id: 'PENDING', label: '추첨 대기중' },
];

export const SystemFolderSidebar: React.FC<SystemFolderSidebarProps> = ({
  items,
  filters,
  onChange,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    episode: true,
    year: true,
    rank: true,
    algorithm: true,
  });
  const [showAllEpisodes, setShowAllEpisodes] = useState(false);

  const toggleGroup = (key: string) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const facets = useMemo(() => {
    const episodeMap = new Map<number, number>();
    const yearMap = new Map<number, number>();
    const rankMap = new Map<string, number>();
    const algoMap = new Map<
      string,
      { label: string; isPremium: boolean; count: number }
    >();

    for (const item of items) {
      episodeMap.set(item.episode, (episodeMap.get(item.episode) ?? 0) + 1);
      yearMap.set(item.year, (yearMap.get(item.year) ?? 0) + 1);
      const rk = getItemRankKey(item);
      rankMap.set(rk, (rankMap.get(rk) ?? 0) + 1);
      const algo = getItemAlgorithmKey(item);
      const prev = algoMap.get(algo.key);
      algoMap.set(algo.key, {
        label: algo.label,
        isPremium: algo.isPremium,
        count: (prev?.count ?? 0) + 1,
      });
    }

    return {
      episodes: Array.from(episodeMap.entries()).sort((a, b) => b[0] - a[0]),
      years: Array.from(yearMap.entries()).sort((a, b) => b[0] - a[0]),
      ranks: RANK_OPTIONS.map((opt) => ({
        ...opt,
        count: rankMap.get(opt.id) ?? 0,
      })).filter((r) => r.count > 0 || filters.rank === r.id),
      algorithms: Array.from(algoMap.entries())
        .map(([key, val]) => ({ key, ...val }))
        .sort(
          (a, b) =>
            Number(b.key.endsWith('_ULTRA_PREMIUM')) -
              Number(a.key.endsWith('_ULTRA_PREMIUM')) ||
            Number(b.isPremium) - Number(a.isPremium) ||
            b.count - a.count,
        ),
    };
  }, [items, filters.rank]);

  const hasActiveFilter =
    filters.episode !== null ||
    filters.year !== null ||
    filters.rank !== null ||
    filters.algorithm !== null;

  const visibleEpisodes = showAllEpisodes
    ? facets.episodes
    : facets.episodes.slice(0, 6);

  return (
    <div className="bento-card p-3.5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-glass-border">
        <div className="flex items-center gap-1.5 min-w-0">
          <FilterSlidersIcon
            size={15}
            className="text-primary-purple shrink-0"
          />
          <h2 className="m-0 text-xs font-extrabold uppercase tracking-wider text-main whitespace-nowrap">
            시스템 폴더
          </h2>
        </div>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={() =>
              onChange({
                episode: null,
                year: null,
                rank: null,
                algorithm: null,
              })
            }
            className="text-[0.68rem] font-bold text-primary-cyan hover:underline bg-transparent border-none cursor-pointer p-0 whitespace-nowrap shrink-0"
          >
            초기화
          </button>
        )}
      </div>

      {/* 1. 회차별 */}
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => toggleGroup('episode')}
          className="w-full flex items-center justify-between py-1 text-xs font-bold text-main bg-transparent border-none cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <HashIcon size={13} className="text-primary-cyan" />
            <span>회차별</span>
          </span>
          <ChevronDownIcon
            size={13}
            className={`text-dim transition-transform ${
              openGroups.episode ? '' : '-rotate-90'
            }`}
          />
        </button>
        {openGroups.episode && (
          <div className="flex flex-col gap-0.5 pl-1">
            {visibleEpisodes.length === 0 ? (
              <span className="text-[0.7rem] text-dim px-2 py-1">
                데이터 없음
              </span>
            ) : (
              <>
                {visibleEpisodes.map(([ep, count]) => {
                  const active = filters.episode === ep;
                  return (
                    <button
                      key={ep}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...filters,
                          episode: active ? null : ep,
                        })
                      }
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary-cyan/12 border-primary-cyan/35 text-primary-cyan font-bold'
                          : 'bg-transparent border-transparent text-muted hover:bg-surface hover:text-main'
                      }`}
                    >
                      <span className="tabular-nums">제 {ep}회차</span>
                      <span className="text-[0.68rem] tabular-nums opacity-75">
                        {count}
                      </span>
                    </button>
                  );
                })}
                {facets.episodes.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllEpisodes((v) => !v)}
                    className="mt-0.5 px-2.5 py-1 text-[0.7rem] font-semibold text-primary-cyan hover:underline text-left bg-transparent border-none cursor-pointer"
                  >
                    {showAllEpisodes
                      ? '접기'
                      : `회차 더 보기 (+${facets.episodes.length - 6})`}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* 2. 연도별 */}
      <div className="border-t border-glass-border pt-2 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => toggleGroup('year')}
          className="w-full flex items-center justify-between py-1 text-xs font-bold text-main bg-transparent border-none cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <CalendarIcon size={13} className="text-emerald-500" />
            <span>연도별</span>
          </span>
          <ChevronDownIcon
            size={13}
            className={`text-dim transition-transform ${
              openGroups.year ? '' : '-rotate-90'
            }`}
          />
        </button>
        {openGroups.year && (
          <div className="flex flex-col gap-0.5 pl-1">
            {facets.years.length === 0 ? (
              <span className="text-[0.7rem] text-dim px-2 py-1">
                데이터 없음
              </span>
            ) : (
              facets.years.map(([yr, count]) => {
                const active = filters.year === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() =>
                      onChange({ ...filters, year: active ? null : yr })
                    }
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-600 dark:text-emerald-400 font-bold'
                        : 'bg-transparent border-transparent text-muted hover:bg-surface hover:text-main'
                    }`}
                  >
                    <span className="tabular-nums">{yr}년</span>
                    <span className="text-[0.68rem] tabular-nums opacity-75">
                      {count}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 3. 등수별 */}
      <div className="border-t border-glass-border pt-2 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => toggleGroup('rank')}
          className="w-full flex items-center justify-between py-1 text-xs font-bold text-main bg-transparent border-none cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <TrophyIcon size={13} className="text-amber-500" />
            <span>등수별</span>
          </span>
          <ChevronDownIcon
            size={13}
            className={`text-dim transition-transform ${
              openGroups.rank ? '' : '-rotate-90'
            }`}
          />
        </button>
        {openGroups.rank && (
          <div className="flex flex-col gap-0.5 pl-1">
            {facets.ranks.length === 0 ? (
              <span className="text-[0.7rem] text-dim px-2 py-1">
                데이터 없음
              </span>
            ) : (
              facets.ranks.map((r) => {
                const active = filters.rank === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      onChange({ ...filters, rank: active ? null : r.id })
                    }
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/12 border-amber-500/35 text-amber-600 dark:text-amber-400 font-bold'
                        : 'bg-transparent border-transparent text-muted hover:bg-surface hover:text-main'
                    }`}
                  >
                    <span>{r.label}</span>
                    <span className="text-[0.68rem] tabular-nums opacity-75">
                      {r.count}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 4. 유형별 (생성 · 분석) */}
      <div className="border-t border-glass-border pt-2 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => toggleGroup('algorithm')}
          className="w-full flex items-center justify-between py-1 text-xs font-bold text-main bg-transparent border-none cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <CpuIcon size={13} className="text-primary-purple" />
            <span>유형별</span>
          </span>
          <ChevronDownIcon
            size={13}
            className={`text-dim transition-transform ${
              openGroups.algorithm ? '' : '-rotate-90'
            }`}
          />
        </button>
        {openGroups.algorithm && (
          <div className="flex flex-col gap-0.5 pl-1 max-h-[240px] overflow-y-auto">
            {facets.algorithms.length === 0 ? (
              <span className="text-[0.7rem] text-dim px-2 py-1">
                데이터 없음
              </span>
            ) : (
              facets.algorithms.map((algo) => {
                const active = filters.algorithm === algo.key;
                return (
                  <button
                    key={algo.key}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...filters,
                        algorithm: active ? null : algo.key,
                      })
                    }
                    className={`w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary-purple/12 border-primary-purple/35 text-primary-purple font-bold'
                        : 'bg-transparent border-transparent text-muted hover:bg-surface hover:text-main'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0 flex-1">
                      {algo.key.endsWith('_ULTRA_PREMIUM') ? (
                        <span
                          title="U · PREMIUM"
                          className="ultra-premium-badge-circle inline-flex h-4 w-4 items-center justify-center rounded-full shrink-0"
                        >
                          <UltraBadgeIcon size={10} />
                        </span>
                      ) : (
                        algo.isPremium && (
                          <span
                            title="PREMIUM"
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-500 shrink-0"
                          >
                            <CrownIcon size={9} />
                          </span>
                        )
                      )}
                      <TruncatedTooltipText
                        text={algo.label}
                        className="min-w-0 flex-1 text-left"
                      />
                    </span>
                    <span className="text-[0.68rem] tabular-nums opacity-75 shrink-0">
                      {algo.count}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
