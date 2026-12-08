import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { API_BASE_URL } from '../utils';
import { authFetch } from '../context/AuthContext';
import {
  FavoriteNumbersCard,
  PredictionStatsCard,
} from './profile/ProfileStatsDashboard';
import {
  DEFAULT_PROFILE_VISIBILITY,
  type FavoriteNumberItem,
  type ProfileStatsBucket,
  type ProfileVisibilitySettings,
  type StatsFilterScope,
  type UserProfileStatsData,
} from './profile/types';

interface UserProfileModalProps {
  userId: string;
  onClose: () => void;
}

interface WinningStatsMap {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

interface PublicUserProfile {
  nickname: string | null;
  avatarUrl: string | null;
  joinedAt?: string | null;
  visibility?: ProfileVisibilitySettings;
  winningStats: WinningStatsMap | null;
  buckets?: {
    all: ProfileStatsBucket;
    prediction: ProfileStatsBucket;
    personalAnalysis: ProfileStatsBucket;
  } | null;
  favoriteNumbers?: {
    all: FavoriteNumberItem[];
    prediction: FavoriteNumberItem[];
    personalAnalysis: FavoriteNumberItem[];
  } | null;
  community?: {
    postCount: number;
    receivedLikes: number;
    verifiedWinCount: number;
  } | null;
}

function PrivateSectionCard({
  title,
  accentClass = 'bg-dim',
  message,
}: {
  title: string;
  accentClass?: string;
  message: string;
}) {
  return (
    <section className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-3">
      <h3 className="m-0 text-[0.95rem] sm:text-[1rem] font-bold text-main flex items-center gap-2">
        <span className={`w-1 h-4 ${accentClass} rounded-xs`} />
        {title}
      </h3>
      <div className="flex-1 rounded-xl border border-dashed border-glass-border/80 bg-canvas/40 px-4 py-6 flex flex-col items-center justify-center text-center gap-2">
        <div className="w-9 h-9 rounded-full bg-surface border border-glass-border flex items-center justify-center text-dim">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <span className="text-[0.82rem] text-dim font-medium">{message}</span>
      </div>
    </section>
  );
}

function getBestRankBadgeStyle(rank: number): {
  label: string;
  className: string;
} {
  switch (rank) {
    case 1:
      return {
        label: '최고 1등',
        className:
          'bg-amber-400/15 text-amber-300 border-amber-400/40 shadow-[0_0_10px_rgba(251,191,36,0.2)]',
      };
    case 2:
      return {
        label: '최고 2등',
        className: 'bg-orange-400/15 text-orange-300 border-orange-400/35',
      };
    case 3:
      return {
        label: '최고 3등',
        className:
          'bg-primary-cyan/15 text-primary-cyan border-primary-cyan/35',
      };
    case 4:
      return {
        label: '최고 4등',
        className:
          'bg-primary-purple/15 text-primary-purple border-primary-purple/35',
      };
    default:
      return {
        label: '최고 5등',
        className: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
      };
  }
}

function getOverallBestRank(profile: PublicUserProfile | null): number | null {
  if (!profile) return null;
  const predBest = profile.buckets?.all.bestRank ?? null;
  let verifiedBest: number | null = null;
  for (const r of [1, 2, 3, 4, 5] as const) {
    if ((profile.winningStats?.[r] ?? 0) > 0) {
      verifiedBest = r;
      break;
    }
  }
  if (predBest !== null && verifiedBest !== null) {
    return Math.min(predBest, verifiedBest);
  }
  return predBest ?? verifiedBest;
}

export function UserProfileModal({ userId, onClose }: UserProfileModalProps) {
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filterScope, setFilterScope] = useState<StatsFilterScope>('all');
  const [retryKey, setRetryKey] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(false);
    setRetryKey((k) => k + 1);
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await authFetch(`${API_BASE_URL}/user/profile/${userId}`);
        if (cancelled) return;
        if (!res.ok) {
          setError(true);
          return;
        }
        const json = await res.json();
        if (cancelled) return;
        if (json.data) {
          setProfile(json.data);
          setError(false);
        } else {
          setError(true);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to fetch profile', err);
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [userId, retryKey]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const displayName = profile?.nickname || '익명';
  const visibility = profile?.visibility ?? DEFAULT_PROFILE_VISIBILITY;
  const bestRank = getOverallBestRank(profile);
  const rankBadge = bestRank ? getBestRankBadgeStyle(bestRank) : null;

  const statsData: UserProfileStatsData | null = profile?.buckets
    ? {
        buckets: profile.buckets,
        community: {
          postCount: profile.community?.postCount ?? 0,
          receivedLikes: profile.community?.receivedLikes ?? 0,
          archiveFolderCount: 0,
        },
      }
    : null;

  const verifiedWinCount =
    profile?.community?.verifiedWinCount ??
    (profile?.winningStats
      ? (profile.winningStats[1] || 0) +
        (profile.winningStats[2] || 0) +
        (profile.winningStats[3] || 0) +
        (profile.winningStats[4] || 0) +
        (profile.winningStats[5] || 0)
      : 0);

  return createPortal(
    <div
      className="fixed inset-0 bg-overlay backdrop-blur-md flex items-center justify-center z-[1000] p-3 sm:p-5 box-border"
      onClick={onClose}
    >
      <div
        className="glass-card bg-card border border-glass-border rounded-2xl w-full max-w-[820px] max-h-[88dvh] text-main shadow-glass relative flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-glass-border/80 shrink-0 flex items-center justify-between gap-2">
          <h2 className="m-0 text-[1.1rem] sm:text-[1.25rem] font-extrabold text-main tracking-tight truncate">
            {loading ? '유저 프로필' : `${displayName}님의 프로필`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="모달 닫기"
            className="w-8 h-8 rounded-lg bg-transparent hover:bg-surface border-none text-dim hover:text-main cursor-pointer text-[1.1rem] shrink-0 flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!loading && error && !profile ? (
            <div className="py-14 text-center flex flex-col items-center gap-3">
              <div className="text-[0.92rem] text-dim">
                유저 정보를 불러올 수 없습니다.
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="px-4 py-1.5 rounded-lg bg-primary-cyan/15 hover:bg-primary-cyan/25 text-primary-cyan border border-primary-cyan/30 text-[0.82rem] font-bold cursor-pointer transition-colors"
              >
                다시 시도
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Row 1 Left: User Identity Card */}
              <div className="md:col-span-5">
                <div className="h-full relative overflow-hidden rounded-2xl border border-glass-border bg-linear-to-br from-surface via-surface to-primary-cyan/[0.04] p-5 sm:p-6 shadow-glass flex flex-col items-center justify-center text-center gap-3.5">
                  <div className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-primary-cyan/15 blur-2xl" />
                  <div className="pointer-events-none absolute -bottom-10 -left-10 h-24 w-24 rounded-full bg-primary-purple/10 blur-2xl" />

                  {loading ? (
                    <>
                      <div className="w-20 h-20 rounded-full bg-canvas/70 animate-pulse" />
                      <div className="h-6 w-28 rounded bg-canvas/70 animate-pulse" />
                      <div className="h-6 w-24 rounded-full bg-canvas/70 animate-pulse" />
                    </>
                  ) : (
                    <>
                      <div className="relative w-20 h-20 rounded-full bg-linear-to-br from-primary-cyan/20 to-primary-purple/20 border-2 border-primary-cyan/35 flex items-center justify-center text-[2rem] font-extrabold text-main overflow-hidden shadow-[0_0_18px_var(--primary-cyan-glow)]">
                        {profile?.avatarUrl ? (
                          <img
                            src={profile.avatarUrl}
                            alt={displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          displayName.substring(0, 1)
                        )}
                      </div>

                      <div className="relative flex flex-col items-center gap-2 max-w-full">
                        <div className="text-[1.35rem] sm:text-[1.45rem] font-extrabold text-main tracking-tight truncate max-w-[240px]">
                          {displayName}
                        </div>

                        <div className="min-h-[26px] flex items-center justify-center flex-wrap gap-1.5">
                          {rankBadge ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.74rem] font-bold ${rankBadge.className}`}
                            >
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
                                className="shrink-0"
                              >
                                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                                <path d="M4 22h16" />
                                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                              </svg>
                              {rankBadge.label}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-glass-border bg-canvas/60 px-2.5 py-0.5 text-[0.72rem] font-medium text-dim">
                              당첨 도전 중
                            </span>
                          )}
                        </div>

                        {profile?.joinedAt && (
                          <div className="inline-flex items-center gap-1 text-[0.74rem] text-dim mt-0.5">
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                              className="opacity-70"
                            >
                              <rect
                                x="3"
                                y="4"
                                width="18"
                                height="18"
                                rx="2"
                                ry="2"
                              />
                              <line x1="16" y1="2" x2="16" y2="6" />
                              <line x1="8" y1="2" x2="8" y2="6" />
                              <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                            <span className="tabular-nums">
                              {new Date(profile.joinedAt).toLocaleDateString()}{' '}
                              가입
                            </span>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Row 1 Right: 예측 성적 */}
              <div className="md:col-span-7">
                {!loading && !visibility.showPredictionStats ? (
                  <PrivateSectionCard
                    title="예측 성적"
                    accentClass="bg-primary-cyan"
                    message="사용자가 예측 성적을 비공개로 설정했습니다."
                  />
                ) : (
                  <PredictionStatsCard
                    stats={statsData}
                    loading={loading}
                    error={error}
                    filterScope={filterScope}
                    onFilterChange={setFilterScope}
                    onRetry={handleRetry}
                    title="예측 성적"
                    isPublicView
                  />
                )}
              </div>

              {/* Row 2 Left: 커뮤니티 & 게시판 당첨 인증 */}
              <div className="md:col-span-5">
                {!loading && !visibility.showCommunityStats ? (
                  <PrivateSectionCard
                    title="커뮤니티 & 당첨 인증"
                    accentClass="bg-dim"
                    message="사용자가 커뮤니티 및 당첨 인증을 비공개로 설정했습니다."
                  />
                ) : (
                  <section className="h-full rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="m-0 text-[0.95rem] sm:text-[1rem] font-bold text-main flex items-center gap-2">
                        <span className="w-1 h-4 bg-dim rounded-xs" />
                        커뮤니티 & 당첨 인증
                      </h3>
                    </div>

                    {loading ? (
                      <div className="flex flex-col gap-2.5 flex-1">
                        <div className="grid grid-cols-3 gap-2">
                          {[0, 1, 2].map((i) => (
                            <div
                              key={i}
                              className="h-[58px] rounded-xl bg-canvas/60 animate-pulse"
                            />
                          ))}
                        </div>
                        <div className="h-[46px] rounded-xl bg-canvas/60 animate-pulse" />
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-2.5 flex flex-col items-center justify-center text-center">
                            <span className="text-[0.68rem] text-dim">
                              작성 글
                            </span>
                            <span className="mt-1 text-[1.1rem] font-extrabold text-main tabular-nums leading-none">
                              {(
                                profile?.community?.postCount ?? 0
                              ).toLocaleString()}
                            </span>
                          </div>
                          <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-2.5 flex flex-col items-center justify-center text-center">
                            <span className="text-[0.68rem] text-dim">
                              받은 좋아요
                            </span>
                            <span className="mt-1 text-[1.1rem] font-extrabold text-primary-cyan tabular-nums leading-none">
                              {(
                                profile?.community?.receivedLikes ?? 0
                              ).toLocaleString()}
                            </span>
                          </div>
                          <div className="rounded-xl border border-glass-border/80 bg-canvas/50 p-2.5 flex flex-col items-center justify-center text-center">
                            <span className="text-[0.68rem] text-dim">
                              당첨 인증
                            </span>
                            <span className="mt-1 text-[1.1rem] font-extrabold text-primary-purple tabular-nums leading-none">
                              {verifiedWinCount.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[0.7rem] font-semibold text-dim">
                              게시판 당첨 인증 내역
                            </span>
                            <span className="text-[0.68rem] text-dim tabular-nums">
                              총 {verifiedWinCount.toLocaleString()}건
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-1.5">
                            {([1, 2, 3, 4, 5] as const).map((rank) => {
                              const count = profile?.winningStats?.[rank] ?? 0;
                              const hasCount = count > 0;
                              return (
                                <div
                                  key={rank}
                                  className={`rounded-lg border py-1.5 px-1 flex flex-col items-center gap-0.5 ${
                                    hasCount
                                      ? 'border-primary-cyan/35 bg-primary-cyan/10 text-primary-cyan'
                                      : 'border-glass-border/60 bg-canvas/40 text-dim'
                                  }`}
                                >
                                  <span className="text-[0.66rem] font-bold">
                                    {rank}등
                                  </span>
                                  <span
                                    className={`text-[0.82rem] font-extrabold tabular-nums leading-none ${
                                      hasCount ? '' : 'text-dim/65'
                                    }`}
                                  >
                                    {count}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </section>
                )}
              </div>

              {/* Row 2 Right: 최애 번호 TOP 6 */}
              <div className="md:col-span-7">
                {!loading && !visibility.showFavoriteNumbers ? (
                  <PrivateSectionCard
                    title="최애 번호 TOP 6"
                    accentClass="bg-primary-purple"
                    message="사용자가 최애 번호를 비공개로 설정했습니다."
                  />
                ) : (
                  <FavoriteNumbersCard
                    stats={statsData}
                    loading={loading}
                    filterScope={filterScope}
                    overrideFavorites={
                      profile?.favoriteNumbers
                        ? profile.favoriteNumbers[filterScope]
                        : null
                    }
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
