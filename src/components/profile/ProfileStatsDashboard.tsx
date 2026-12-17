import { LottoBall } from '../LottoBall';
import type {
  FavoriteNumberItem,
  ProfileStatsBucket,
  StatsFilterScope,
  UserProfileStatsData,
} from './types';

export interface ProfileStatsCardProps {
  stats: UserProfileStatsData | null;
  loading: boolean;
  error: boolean;
  filterScope: StatsFilterScope;
  onFilterChange: (scope: StatsFilterScope) => void;
  onRetry: () => void;
  title?: string;
  isPublicView?: boolean;
}

const FILTER_OPTIONS: { id: StatsFilterScope; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'prediction', label: '예측 생성' },
  { id: 'personalAnalysis', label: '번호 분석' },
];

const RANK_META = [
  {
    key: 'rank1' as const,
    label: '1등',
    activeClass:
      'border-amber-400/45 bg-amber-400/12 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.14)]',
    barClass: 'bg-amber-400',
  },
  {
    key: 'rank2' as const,
    label: '2등',
    activeClass: 'border-orange-400/40 bg-orange-400/12 text-orange-300',
    barClass: 'bg-orange-400',
  },
  {
    key: 'rank3' as const,
    label: '3등',
    activeClass: 'border-primary-cyan/40 bg-primary-cyan/12 text-primary-cyan',
    barClass: 'bg-primary-cyan',
  },
  {
    key: 'rank4' as const,
    label: '4등',
    activeClass:
      'border-primary-purple/40 bg-primary-purple/12 text-primary-purple',
    barClass: 'bg-primary-purple',
  },
  {
    key: 'rank5' as const,
    label: '5등',
    activeClass: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
    barClass: 'bg-emerald-400',
  },
];

function getScopeLabel(scope: StatsFilterScope): string {
  if (scope === 'prediction') return '예측 생성';
  if (scope === 'personalAnalysis') return '번호 분석';
  return '전체 활동';
}

function BucketStatsContent({
  bucket,
  scope,
  predictionTotal,
  personalTotal,
}: {
  bucket: ProfileStatsBucket;
  scope: StatsFilterScope;
  predictionTotal: number;
  personalTotal: number;
}) {
  if (bucket.totalCount === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-glass-border bg-canvas/40 px-4 py-6 text-center">
        <div className="text-[0.88rem] font-semibold text-main mb-1">
          {scope === 'prediction'
            ? '예측번호 생성 기록이 아직 없습니다'
            : '개인번호 분석 기록이 아직 없습니다'}
        </div>
        <div className="text-[0.78rem] text-dim">
          {scope === 'prediction'
            ? 'AI 알고리즘으로 예측번호를 생성하면 당첨 성적이 집계됩니다.'
            : '직접 선택한 번호를 분석하면 당첨 성적이 집계됩니다.'}
        </div>
      </div>
    );
  }

  const maxRankCount = Math.max(
    1,
    bucket.ranks.rank1,
    bucket.ranks.rank2,
    bucket.ranks.rank3,
    bucket.ranks.rank4,
    bucket.ranks.rank5,
  );

  return (
    <div className="flex flex-col gap-3.5">
      {/* 3 Core KPI Tiles */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-2.5 sm:p-3 flex flex-col">
          <span className="text-[0.7rem] text-dim font-medium">
            {getScopeLabel(scope)}
          </span>
          <span className="mt-1 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-main tabular-nums leading-tight">
            {bucket.totalCount.toLocaleString()}
            <span className="text-[0.72rem] font-normal text-dim ml-0.5">
              회
            </span>
          </span>
          <span className="mt-1 text-[0.68rem] text-dim truncate tabular-nums">
            {scope === 'all'
              ? `생성 ${predictionTotal} · 분석 ${personalTotal}`
              : bucket.pendingCount > 0
                ? `추첨 대기 ${bucket.pendingCount}`
                : '전체 집계'}
          </span>
        </div>

        <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-2.5 sm:p-3 flex flex-col">
          <span className="text-[0.7rem] text-dim font-medium">추첨 완료</span>
          <span className="mt-1 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-main tabular-nums leading-tight">
            {bucket.drawnCount.toLocaleString()}
            <span className="text-[0.72rem] font-normal text-dim ml-0.5">
              회
            </span>
          </span>
          <span className="mt-1 text-[0.68rem] text-dim truncate tabular-nums">
            {bucket.pendingCount > 0
              ? `대기 ${bucket.pendingCount}회`
              : '모두 추첨됨'}
          </span>
        </div>

        <div className="rounded-xl border border-primary-cyan/25 bg-primary-cyan/[0.06] p-2.5 sm:p-3 flex flex-col">
          <span className="text-[0.7rem] text-primary-cyan font-semibold">
            당첨률
          </span>
          <span className="mt-1 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-main tabular-nums leading-tight">
            {bucket.winRate !== null ? `${bucket.winRate}%` : '-'}
          </span>
          <span className="mt-1 text-[0.68rem] text-dim truncate tabular-nums">
            {bucket.drawnCount > 0
              ? `총 ${bucket.totalWins.toLocaleString()}회 당첨`
              : '추첨 대기'}
          </span>
        </div>
      </div>

      {/* 1st ~ 5th Rank Breakdown */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[0.75rem] font-semibold text-dim">
            당첨 등수별 횟수
          </span>
          <span className="text-[0.7rem] text-dim tabular-nums">
            총 {bucket.totalWins.toLocaleString()}회 당첨
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {RANK_META.map((rank) => {
            const count = bucket.ranks[rank.key];
            const hasWins = count > 0;
            const fillPct = hasWins
              ? Math.max(18, Math.round((count / maxRankCount) * 100))
              : 0;

            return (
              <div
                key={rank.key}
                className={`rounded-xl border px-2 py-2.5 sm:py-3 flex flex-col items-center justify-between gap-1.5 transition-colors ${
                  hasWins
                    ? rank.activeClass
                    : 'border-glass-border/70 bg-canvas/40 text-dim'
                }`}
              >
                <span className="text-[0.72rem] font-bold">{rank.label}</span>
                <span
                  className={`text-[1rem] sm:text-[1.15rem] font-extrabold tabular-nums leading-none ${
                    hasWins ? '' : 'text-dim/65'
                  }`}
                >
                  {count.toLocaleString()}
                  <span className="text-[0.65rem] font-normal ml-0.5 opacity-75">
                    회
                  </span>
                </span>
                <div className="w-full h-1 rounded-full bg-canvas/70 overflow-hidden">
                  {hasWins && (
                    <div
                      className={`h-full rounded-full ${rank.barClass}`}
                      style={{ width: `${fillPct}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Row 1 Right Card: 내 예측 성적 */
export function PredictionStatsCard({
  stats,
  loading,
  error,
  filterScope,
  onFilterChange,
  onRetry,
  title = '내 예측 성적',
  isPublicView = false,
}: ProfileStatsCardProps) {
  if (loading && !stats) {
    return (
      <section
        aria-busy="true"
        className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-28 rounded bg-canvas/80 animate-pulse" />
          <div className="h-7 w-44 rounded-lg bg-canvas/80 animate-pulse" />
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[74px] rounded-xl bg-canvas/60 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-[64px] rounded-xl bg-canvas/60 animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (error && !stats) {
    return (
      <section className="h-full rounded-2xl border border-glass-border bg-surface p-5 text-center flex flex-col items-center justify-center gap-2.5">
        <div className="text-[0.88rem] text-dim">
          활동 통계를 불러오지 못했습니다.
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="px-3.5 py-1.5 rounded-lg bg-primary-cyan/15 hover:bg-primary-cyan/25 text-primary-cyan border border-primary-cyan/30 text-[0.8rem] font-bold cursor-pointer transition-colors"
        >
          다시 시도
        </button>
      </section>
    );
  }

  if (!stats) return null;

  const { buckets } = stats;
  const activeBucket = buckets[filterScope];
  const isCompletelyEmpty = buckets.all.totalCount === 0;

  return (
    <section className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-[0.95rem] sm:text-[1rem] font-bold text-main flex items-center gap-2">
          <span className="w-1 h-4 bg-primary-cyan rounded-xs" />
          {title}
        </h3>

        {!isCompletelyEmpty && (
          <div
            role="tablist"
            aria-label="통계 집계 범위"
            className="inline-flex items-center rounded-lg border border-glass-border bg-canvas/70 p-0.5"
          >
            {FILTER_OPTIONS.map((opt) => {
              const isActive = filterScope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFilterChange(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-[0.72rem] sm:text-[0.75rem] border-none cursor-pointer transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-cyan text-white font-bold shadow-xs'
                      : 'bg-transparent text-dim hover:text-main font-medium'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isCompletelyEmpty ? (
        <div className="flex-1 rounded-xl border border-dashed border-primary-cyan/30 bg-linear-to-br from-primary-cyan/[0.06] to-primary-purple/[0.04] px-4 py-6 text-center flex flex-col items-center justify-center gap-1.5">
          <div className="text-[0.95rem] font-bold text-main">
            {isPublicView
              ? '아직 예측·분석 기록이 없습니다'
              : '첫 번호를 생성하거나 분석해 보세요'}
          </div>
          <p className="m-0 text-[0.8rem] text-dim leading-relaxed max-w-[340px]">
            {isPublicView
              ? '예측번호 생성 또는 개인번호 분석 기록이 쌓이면 이곳에 표시됩니다.'
              : '예측번호 생성 또는 개인번호 분석을 이용하면 당첨 등수별 기록, 당첨률, 나만의 최애 번호 TOP 6가 자동으로 채워집니다.'}
          </p>
        </div>
      ) : (
        <BucketStatsContent
          bucket={activeBucket}
          scope={filterScope}
          predictionTotal={buckets.prediction.totalCount}
          personalTotal={buckets.personalAnalysis.totalCount}
        />
      )}
    </section>
  );
}

/** Row 2 Right Card: 최애 번호 TOP 6 */
export function FavoriteNumbersCard({
  stats,
  loading,
  filterScope,
  overrideFavorites,
}: Pick<ProfileStatsCardProps, 'stats' | 'loading' | 'filterScope'> & {
  overrideFavorites?: FavoriteNumberItem[] | null;
}) {
  if (loading && !stats && !overrideFavorites) {
    return (
      <section
        aria-busy="true"
        className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-3"
      >
        <div className="h-4 w-32 rounded bg-canvas/80 animate-pulse" />
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-[82px] rounded-xl bg-canvas/60 animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  const activeBucket = stats?.buckets[filterScope];
  const favorites = overrideFavorites ?? activeBucket?.favoriteNumbers ?? [];

  return (
    <section className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="m-0 text-[0.95rem] sm:text-[1rem] font-bold text-main flex items-center gap-2">
          <span className="w-1 h-4 bg-primary-purple rounded-xs" />
          최애 번호 TOP {favorites.length > 0 ? favorites.length : 6}
        </h3>
        <span className="text-[0.72rem] text-dim">
          {getScopeLabel(filterScope)} 기준
        </span>
      </div>

      {favorites.length === 0 ? (
        <div className="flex-1 rounded-xl border border-dashed border-glass-border bg-canvas/40 px-4 py-5 flex items-center justify-center text-center text-[0.8rem] text-dim">
          번호 기록이 쌓이면 가장 자주 등장한 번호 TOP 6가 표시됩니다.
        </div>
      ) : (
        <div className="my-auto grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {favorites.map((item, idx) => (
            <div
              key={item.number}
              className={`rounded-xl border py-3 px-2 flex flex-col items-center justify-center gap-2 relative transition-colors ${
                idx === 0
                  ? 'border-amber-400/35 bg-amber-400/[0.05]'
                  : 'border-glass-border/75 bg-canvas/50'
              }`}
            >
              {idx === 0 && (
                <span className="absolute -top-2 -right-1 text-[0.65rem] font-bold px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 leading-none">
                  1위
                </span>
              )}
              <LottoBall
                number={item.number}
                size="sm"
                className="!w-9 !h-9 sm:!w-10 sm:!h-10 !text-[0.82rem] sm:!text-[0.9rem]"
              />
              <span className="text-[0.74rem] font-semibold text-dim tabular-nums">
                {item.count.toLocaleString()}회
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Row 3 Right Card: 커뮤니티 & 아카이빙 */
export function CommunitySummaryCard({
  stats,
  loading,
  onNavigateToPosts,
  onNavigateToArchive,
}: Pick<ProfileStatsCardProps, 'stats' | 'loading'> & {
  onNavigateToPosts?: () => void;
  onNavigateToArchive?: () => void;
}) {
  if (loading && !stats) {
    return (
      <section
        aria-busy="true"
        className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-3"
      >
        <div className="h-4 w-32 rounded bg-canvas/80 animate-pulse" />
        <div className="grid grid-cols-3 gap-2.5 flex-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="min-h-[68px] rounded-xl bg-canvas/60 animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  const community = stats?.community ?? {
    postCount: 0,
    receivedLikes: 0,
    archiveFolderCount: 0,
  };

  return (
    <section className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-3">
      <h3 className="m-0 text-[0.95rem] sm:text-[1rem] font-bold text-main flex items-center gap-2">
        <span className="w-1 h-4 bg-dim rounded-xs" />
        커뮤니티 & 아카이빙
      </h3>
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5 flex-1">
        {onNavigateToPosts ? (
          <button
            type="button"
            onClick={onNavigateToPosts}
            className="group rounded-xl border border-glass-border/80 hover:border-primary-cyan/50 bg-canvas/50 hover:bg-primary-cyan/[0.06] p-3 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
          >
            <span className="text-[0.72rem] text-dim group-hover:text-primary-cyan inline-flex items-center gap-0.5 transition-colors">
              작성 글
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </span>
            <span className="mt-1.5 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-main tabular-nums leading-none">
              {community.postCount.toLocaleString()}
            </span>
          </button>
        ) : (
          <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-3 flex flex-col items-center justify-center text-center">
            <span className="text-[0.72rem] text-dim">작성 글</span>
            <span className="mt-1.5 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-main tabular-nums leading-none">
              {community.postCount.toLocaleString()}
            </span>
          </div>
        )}
        <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-3 flex flex-col items-center justify-center text-center">
          <span className="text-[0.72rem] text-dim">받은 좋아요</span>
          <span className="mt-1.5 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-primary-cyan tabular-nums leading-none">
            {community.receivedLikes.toLocaleString()}
          </span>
        </div>
        {onNavigateToArchive ? (
          <button
            type="button"
            onClick={onNavigateToArchive}
            className="group rounded-xl border border-glass-border/80 hover:border-primary-purple/50 bg-canvas/50 hover:bg-primary-purple/[0.06] p-3 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
          >
            <span className="text-[0.72rem] text-dim group-hover:text-primary-purple inline-flex items-center gap-0.5 transition-colors">
              아카이빙 폴더
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </span>
            <span className="mt-1.5 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-primary-purple tabular-nums leading-none">
              {community.archiveFolderCount.toLocaleString()}
            </span>
          </button>
        ) : (
          <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-3 flex flex-col items-center justify-center text-center">
            <span className="text-[0.72rem] text-dim">아카이빙 폴더</span>
            <span className="mt-1.5 text-[1.2rem] sm:text-[1.35rem] font-extrabold text-primary-purple tabular-nums leading-none">
              {community.archiveFolderCount.toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
