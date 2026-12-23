import React from 'react';
import { EquippedBadgeIconOnly } from '../Workspace/BadgeEmblem';
import { MiniLottoBalls } from './MiniLottoBalls';
import type { BoardPostSummary } from '../../types/board';

export interface BoardWinningGalleryCardProps {
  post: BoardPostSummary;
  onOpenPost: (postId: number) => void;
}

const OVERLAY_RANK_BADGE_CLASS: Record<number, string> = {
  1: 'bg-amber-950/92 border-amber-400/75 text-amber-200',
  2: 'bg-rose-950/92 border-rose-400/75 text-rose-200',
  3: 'bg-purple-950/92 border-purple-400/75 text-purple-200',
  4: 'bg-sky-950/92 border-sky-400/75 text-sky-200',
  5: 'bg-slate-900/92 border-slate-300/65 text-white',
};

export const BoardWinningGalleryCard: React.FC<
  BoardWinningGalleryCardProps
> = ({ post, onOpenPost }) => {
  const imageUrl =
    post.imageUrl ||
    (post.attachments && post.attachments.length > 0
      ? post.attachments[0].imageUrl
      : null);

  return (
    <button
      type="button"
      onClick={() => onOpenPost(post.id)}
      className="bento-card-interactive group flex flex-col overflow-hidden p-0 text-left cursor-pointer w-full"
    >
      {/* Image / Gradient Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface border-b border-glass-border">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={post.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-cyan/15 via-surface to-amber-500/15">
            <span className="font-display text-2xl font-extrabold text-amber-400/80">
              {post.lottoRank ? `${post.lottoRank}등 당첨` : '당첨 인증'}
            </span>
          </div>
        )}

        {imageUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 via-black/20 to-transparent"
          />
        )}

        <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
          {post.lottoRank && post.lottoRank <= 5 && (
            <span
              className={`inline-flex items-center rounded-md border backdrop-blur-xs py-0.5 px-2 text-[11px] font-extrabold tracking-tight shadow-md ${
                OVERLAY_RANK_BADGE_CLASS[post.lottoRank] ??
                OVERLAY_RANK_BADGE_CLASS[5]
              }`}
            >
              {post.lottoRound ? `${post.lottoRound}회 ` : ''}
              {post.lottoRank}등
            </span>
          )}
          {post.verificationType === 'ONLINE_OCR' ? (
            <span className="rounded-md bg-slate-900/88 backdrop-blur-xs border border-white/25 px-1.5 py-0.5 text-[10px] font-semibold text-slate-100 shadow-md">
              온라인 공유
            </span>
          ) : (
            <span className="rounded-md bg-emerald-950/90 backdrop-blur-xs border border-emerald-400/55 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200 shadow-md">
              QR 인증
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
        <div className="flex flex-col gap-1.5">
          <h3 className="m-0 text-sm font-bold text-main group-hover:text-primary-cyan transition-colors line-clamp-2 leading-snug">
            {post.title}
          </h3>
          {post.archivePreview && (
            <MiniLottoBalls
              numbers={post.archivePreview.numbers}
              episode={post.archivePreview.episode}
              totalLinksCount={Math.max(1, post._count?.archiveLinks ?? 1)}
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-glass-border/70 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <span className="truncate font-medium">
              {post.user?.nickname || '익명'}
            </span>
            {!post.isAi && !post.isAdmin && (
              <EquippedBadgeIconOnly badgeKey={post.user?.equippedBadgeKey} />
            )}
          </span>
          <div className="flex items-center gap-2.5 shrink-0 tabular-nums text-dim">
            <span className="inline-flex items-center gap-1">
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              {post.viewCount ?? 0}
            </span>
            <span className="inline-flex items-center gap-1">
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              {post._count?.likes ?? 0}
            </span>
            <span className="inline-flex items-center gap-1">
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              {post._count?.comments ?? 0}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};
