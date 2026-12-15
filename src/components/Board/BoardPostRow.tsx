import React, { useMemo, useState } from 'react';
import { ArchiveBoxIcon } from '../Archive/ArchiveIcons';
import { MiniLottoBalls } from './MiniLottoBalls';
import type { BoardCategoryFilter, BoardPostSummary } from '../../types/board';

export interface BoardPostRowProps {
  post: BoardPostSummary;
  activeCategory: BoardCategoryFilter;
  myPostsOnly: boolean;
  isSelected: boolean;
  onToggleSelect: (postId: number, checked: boolean) => void;
  onOpenPost: (postId: number) => void;
  onOpenNicknameMenu?: (e: React.MouseEvent, post: BoardPostSummary) => void;
  previewSlot?: React.ReactNode;
}

const CATEGORY_META: Record<string, { label: string; className: string }> = {
  FREE: {
    label: '자유',
    className: 'bg-surface text-muted border-glass-border',
  },
  KNOWHOW: {
    label: '노하우',
    className: 'bg-primary-cyan/10 text-primary-cyan border-primary-cyan/25',
  },
  WINNING: {
    label: '당첨',
    className: 'bg-amber-500/12 text-amber-400 border-amber-500/30',
  },
};

function formatCompactDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs >= 0 && diffMs < 60 * 60 * 1000) {
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    return `${mins}분 전`;
  }
  if (diffMs >= 0 && diffMs < 24 * 60 * 60 * 1000) {
    const hrs = Math.floor(diffMs / 3600000);
    return `${hrs}시간 전`;
  }
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear() === now.getFullYear() ? '' : `${String(date.getFullYear()).slice(2)}.`}${mm}.${dd}`;
}

function extractExcerpt(raw?: string): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/#{1,6}\s+/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^>\s*\[![A-Z]+\]\s*/gim, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 80 ? `${cleaned.slice(0, 80)}…` : cleaned;
}

export const BoardPostRow: React.FC<BoardPostRowProps> = ({
  post,
  activeCategory,
  myPostsOnly,
  isSelected,
  onToggleSelect,
  onOpenPost,
  onOpenNicknameMenu,
  previewSlot,
}) => {
  const [mobileBallsExpanded, setMobileBallsExpanded] = useState(false);

  const excerpt = useMemo(() => extractExcerpt(post.content), [post.content]);

  const thumbnailUrl =
    post.imageUrl ||
    (post.attachments && post.attachments.length > 0
      ? post.attachments[0].imageUrl
      : null);

  const isQuantAi = post.isAi && post.aiPostType === 'QUANT_ANALYSIS';
  const isKnowhowAi = post.isAi && post.aiPostType === 'WEEKLY_KNOWHOW';

  const cardSurfaceClass = isQuantAi
    ? 'bg-gradient-to-r from-primary-cyan/[0.06] via-card/85 to-card/85 border-primary-cyan/25 hover:border-primary-cyan/50'
    : isKnowhowAi
      ? 'bg-gradient-to-r from-primary-purple/[0.06] via-card/85 to-card/85 border-primary-purple/25 hover:border-primary-purple/50'
      : 'bg-card/80 border-glass-border/80 hover:bg-card hover:border-primary-cyan/35';

  const archiveCount = post._count?.archiveLinks ?? 0;
  const commentCount = post._count?.comments ?? 0;
  const likeCount = post._count?.likes ?? 0;
  const viewCount = post.viewCount ?? 0;

  const catMeta = CATEGORY_META[post.category];
  const authorName = post.user?.nickname || '익명';
  const authorInitial = authorName.charAt(0).toUpperCase();

  return (
    <article
      className={`group rounded-xl border transition-all duration-150 hover:shadow-xs ${cardSurfaceClass}`}
    >
      <div className="flex items-center gap-3 px-3.5 py-2.5 sm:px-4 sm:py-3">
        {myPostsOnly && (
          <label
            className="flex items-center cursor-pointer shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => onToggleSelect(post.id, e.target.checked)}
              className="h-4 w-4 accent-primary-cyan cursor-pointer"
            />
          </label>
        )}

        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenPost(post.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenPost(post.id);
            }
          }}
          className="flex flex-1 min-w-0 items-center justify-between gap-3 cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan rounded-lg"
        >
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            {/* Row 1: Single Clean Badge + Single-Line Truncated Title */}
            <div className="flex items-center gap-1.5 min-w-0">
              {post.isAi ? (
                <span
                  className={`shrink-0 inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    isQuantAi
                      ? 'border-primary-cyan/35 bg-primary-cyan/12 text-primary-cyan'
                      : 'border-primary-purple/35 bg-primary-purple/12 text-primary-purple'
                  }`}
                >
                  {isQuantAi ? 'AI 정량' : 'AI 노하우'}
                </span>
              ) : (
                activeCategory === 'ALL' &&
                catMeta && (
                  <span
                    className={`shrink-0 inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-none ${catMeta.className}`}
                  >
                    {catMeta.label}
                  </span>
                )
              )}

              {post.category === 'WINNING' &&
                post.lottoRank &&
                post.lottoRank <= 5 && (
                  <>
                    <span
                      className={`shrink-0 badge badge-rank-${post.lottoRank} py-0.5 px-1.5 text-[10px] leading-none`}
                    >
                      {post.lottoRound ? `${post.lottoRound}회 ` : ''}
                      {post.lottoRank}등
                    </span>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                        post.verificationType === 'ONLINE_OCR'
                          ? 'border-slate-400/35 bg-slate-500/15 text-muted'
                          : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-500'
                      }`}
                    >
                      {post.verificationType === 'ONLINE_OCR' ? '온라인' : 'QR'}
                    </span>
                  </>
                )}

              <h3 className="m-0 flex-1 min-w-0 truncate text-[0.93rem] sm:text-[0.96rem] font-semibold tracking-tight text-main group-hover:text-primary-cyan transition-colors">
                {post.title}
              </h3>
            </div>

            {/* Row 2: Compact Meta (Avatar + Author + Date + Optional 1-line Excerpt) */}
            <div className="flex items-center gap-2 min-w-0 text-[11.5px] text-muted">
              <span className="inline-flex items-center gap-1.5 shrink-0">
                {post.isAi ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold shrink-0 ${
                        isQuantAi
                          ? 'bg-primary-cyan/20 text-primary-cyan'
                          : 'bg-primary-purple/20 text-primary-purple'
                      }`}
                    >
                      ✦
                    </span>
                    <span
                      className={`font-semibold whitespace-nowrap ${
                        isQuantAi ? 'text-primary-cyan' : 'text-primary-purple'
                      }`}
                    >
                      AI 분석관
                    </span>
                  </span>
                ) : post.isAdmin ? (
                  <span className="font-bold bg-gradient-to-r from-[#FFD700] to-[#F7931A] bg-clip-text text-transparent whitespace-nowrap">
                    [M] 관리자
                  </span>
                ) : (
                  <span
                    onClick={(e) => {
                      if (onOpenNicknameMenu && post.user?.nickname) {
                        e.stopPropagation();
                        onOpenNicknameMenu(e, post);
                      }
                    }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-primary-cyan/25 to-primary-purple/25 border border-glass-border text-[9px] font-bold text-main shrink-0 bg-cover bg-center"
                      style={
                        post.user?.avatarUrl
                          ? { backgroundImage: `url(${post.user.avatarUrl})` }
                          : undefined
                      }
                    >
                      {!post.user?.avatarUrl && authorInitial}
                    </span>
                    <span className="font-medium text-muted hover:text-main truncate max-w-[110px]">
                      {authorName}
                    </span>
                  </span>
                )}
              </span>

              <span className="text-glass-border-strong shrink-0">·</span>
              <span className="text-dim tabular-nums shrink-0">
                {formatCompactDate(post.createdAt)}
              </span>

              {excerpt && !post.archivePreview && (
                <>
                  <span className="hidden md:inline text-glass-border-strong shrink-0">
                    ·
                  </span>
                  <span className="hidden md:inline flex-1 min-w-0 truncate text-dim/90">
                    {excerpt}
                  </span>
                </>
              )}
            </div>

            {/* Optional Compact Inline Archive Preview (Only when archive-linked) */}
            {previewSlot ? (
              <div className="pt-0.5">{previewSlot}</div>
            ) : post.archivePreview ? (
              <div className="pt-0.5">
                <div className="hidden sm:inline-flex items-center rounded-lg border border-glass-border/60 bg-surface/60 px-2 py-1">
                  <MiniLottoBalls
                    numbers={post.archivePreview.numbers}
                    episode={post.archivePreview.episode}
                    totalLinksCount={Math.max(1, archiveCount)}
                  />
                </div>
                <div className="sm:hidden">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMobileBallsExpanded((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 text-[10.5px] font-bold text-primary-cyan cursor-pointer"
                  >
                    <ArchiveBoxIcon size={10} />
                    <span>
                      조합 {Math.max(1, archiveCount)}개{' '}
                      {mobileBallsExpanded ? '접기' : '보기'}
                    </span>
                  </button>
                  {mobileBallsExpanded && (
                    <div
                      className="mt-1.5 rounded-lg border border-glass-border/60 bg-surface/60 p-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MiniLottoBalls
                        numbers={post.archivePreview.numbers}
                        episode={post.archivePreview.episode}
                        totalLinksCount={Math.max(1, archiveCount)}
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : archiveCount > 0 ? (
              <div className="pt-0.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 text-[10.5px] font-bold text-primary-cyan">
                  <ArchiveBoxIcon size={10} />
                  조합 {archiveCount}개
                </span>
              </div>
            ) : null}
          </div>

          {/* Right Side: Optional 40px Thumbnail + Compact SVG Metrics */}
          <div className="flex items-center gap-3 shrink-0">
            {thumbnailUrl && (
              <img
                src={thumbnailUrl}
                alt={`${post.title} 썸네일`}
                loading="lazy"
                className="h-10 w-10 rounded-lg object-cover border border-glass-border bg-surface shrink-0"
              />
            )}

            <div className="hidden sm:flex items-center gap-2.5 text-[11px] text-dim tabular-nums">
              <span className="inline-flex items-center gap-1" title="조회수">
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
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                {viewCount}
              </span>
              <span
                className={`inline-flex items-center gap-1 ${likeCount > 0 ? 'text-primary-cyan font-semibold' : ''}`}
                title="좋아요"
              >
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
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                {likeCount}
              </span>
              <span
                className={`inline-flex items-center gap-1 ${commentCount > 0 ? 'text-main font-semibold' : ''}`}
                title="댓글"
              >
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
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                {commentCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
