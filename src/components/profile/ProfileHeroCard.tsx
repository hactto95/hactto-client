import { AvatarUpload } from '../AvatarUpload';
import { UltraBadgeIcon } from '../Archive/ArchiveIcons';

interface ProfileHeroCardProps {
  nickname: string;
  userId: string;
  avatarUrl: string | null;
  isSubscribed: boolean;
  isYearly: boolean;
  bestRank: number | null;
  loadingStats: boolean;
  onCopyId: () => void;
  onAvatarUploadSuccess: (newUrl: string) => void;
  showAlert: (type: 'success' | 'error', message: string) => void;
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

export function ProfileHeroCard({
  nickname,
  userId,
  avatarUrl,
  isSubscribed,
  isYearly,
  bestRank,
  loadingStats,
  onCopyId,
  onAvatarUploadSuccess,
  showAlert,
}: ProfileHeroCardProps) {
  const rankBadge = bestRank ? getBestRankBadgeStyle(bestRank) : null;

  return (
    <div className="h-full relative overflow-hidden rounded-2xl border border-glass-border bg-linear-to-br from-surface via-surface to-primary-cyan/[0.04] p-4 sm:p-5 md:p-6 shadow-glass flex flex-col justify-center">
      <div className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-primary-cyan/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-24 w-24 rounded-full bg-primary-purple/10 blur-2xl" />

      <div className="relative flex items-center md:flex-col md:text-center gap-3.5 sm:gap-4">
        <AvatarUpload
          size="md"
          currentAvatarUrl={avatarUrl}
          nickname={nickname}
          onUploadSuccess={onAvatarUploadSuccess}
          showAlert={showAlert}
        />

        <div className="min-w-0 flex-1 md:flex-none md:w-full flex flex-col md:items-center gap-2 md:gap-2.5">
          {/* Row 1: Nickname + Subscription Pill */}
          <div className="flex items-center justify-between md:justify-center gap-2 min-w-0 max-w-full">
            <div className="truncate text-[1.15rem] sm:text-[1.35rem] md:text-[1.5rem] font-extrabold text-main tracking-tight">
              {nickname}
            </div>
            <span
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-extrabold tracking-wide border select-none ${
                isSubscribed
                  ? isYearly
                    ? 'ultra-premium-badge'
                    : 'bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-500/20 text-amber-400 border-amber-400/40 shadow-xs'
                  : 'bg-canvas/70 text-dim border-glass-border font-bold'
              }`}
            >
              {isSubscribed &&
                (isYearly ? (
                  <UltraBadgeIcon size={10} className="shrink-0 opacity-95" />
                ) : (
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="text-amber-400 shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                  </svg>
                ))}
              <span>
                {isSubscribed
                  ? isYearly
                    ? '연간 무제한'
                    : '월간 무제한'
                  : '일반 회원'}
              </span>
            </span>
          </div>

          {/* Row 2: Best Rank Badge (fixed min-h slot to avoid CLS) + ID Copy Chip */}
          <div className="min-h-[26px] flex items-center md:justify-center flex-wrap gap-1.5">
            {loadingStats ? (
              <span
                aria-hidden="true"
                className="inline-block h-[24px] w-[72px] rounded-full bg-canvas/70 animate-pulse"
              />
            ) : rankBadge ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.72rem] font-bold ${rankBadge.className}`}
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

            <button
              type="button"
              onClick={onCopyId}
              title="고유 식별자 복사"
              aria-label="고유 식별자 복사"
              className="inline-flex items-center gap-1.5 rounded-full border border-glass-border/80 bg-canvas/70 hover:bg-canvas px-2.5 py-0.5 text-[0.72rem] text-dim hover:text-main cursor-pointer transition-colors max-w-full"
            >
              <span className="text-primary-cyan font-bold shrink-0">ID</span>
              <span className="font-mono truncate max-w-[96px]">{userId}</span>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 opacity-75"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
