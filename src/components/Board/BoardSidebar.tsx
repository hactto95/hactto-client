import React, { useState } from 'react';
import type { BoardHighlightsData } from '../../types/board';

export interface BoardSidebarProps {
  highlights: BoardHighlightsData | null;
  loading: boolean;
  variant: 'desktop' | 'mobile';
  onOpenPost: (postId: number) => void;
  onSelectAiFilter: () => void;
  onSelectWinningCategory: () => void;
  onCollapseDesktop?: () => void;
}

const EyeIcon = () => (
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
);

const HeartIcon = () => (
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
);

const CommentIcon = () => (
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
);

export const BoardSidebar: React.FC<BoardSidebarProps> = ({
  highlights,
  loading,
  variant,
  onOpenPost,
  onSelectAiFilter,
  onSelectWinningCategory,
  onCollapseDesktop,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (variant === 'mobile') {
    return (
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="w-full flex items-center justify-between gap-2 rounded-2xl border border-glass-border bg-card/80 px-4 py-2.5 text-xs font-bold text-main cursor-pointer hover:border-primary-cyan/40 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary-cyan" />
            이번 주 AI 브리핑 · 인기글 · 당첨 인증
          </span>
          <span className="text-muted text-[11px]">
            {mobileOpen ? '접기' : '펼치기'}
          </span>
        </button>

        {mobileOpen && (
          <div className="mt-3 flex flex-col gap-3">
            <SidebarContent
              highlights={highlights}
              loading={loading}
              onOpenPost={onOpenPost}
              onSelectAiFilter={onSelectAiFilter}
              onSelectWinningCategory={onSelectWinningCategory}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <aside
      aria-label="커뮤니티 하이라이트 사이드바"
      className="hidden lg:flex lg:flex-col gap-4 lg:sticky lg:top-20"
    >
      {onCollapseDesktop && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-dim">
            Community Pulse
          </span>
          <button
            type="button"
            onClick={onCollapseDesktop}
            title="오른쪽 패널 접기"
            className="inline-flex items-center gap-1 rounded-lg border border-glass-border/80 bg-surface/60 px-2 py-1 text-[11px] font-semibold text-muted hover:text-main hover:border-primary-cyan/40 cursor-pointer transition-colors"
          >
            패널 접기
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
              <polyline points="13 17 18 12 13 7" />
              <polyline points="6 17 11 12 6 7" />
            </svg>
          </button>
        </div>
      )}
      <SidebarContent
        highlights={highlights}
        loading={loading}
        onOpenPost={onOpenPost}
        onSelectAiFilter={onSelectAiFilter}
        onSelectWinningCategory={onSelectWinningCategory}
      />
    </aside>
  );
};

const SidebarContent: React.FC<{
  highlights: BoardHighlightsData | null;
  loading: boolean;
  onOpenPost: (postId: number) => void;
  onSelectAiFilter: () => void;
  onSelectWinningCategory: () => void;
}> = ({
  highlights,
  loading,
  onOpenPost,
  onSelectAiFilter,
  onSelectWinningCategory,
}) => {
  if (loading && !highlights) {
    return (
      <>
        <div className="bento-card p-5 animate-pulse space-y-3">
          <div className="h-4 w-28 rounded bg-surface" />
          <div className="h-14 w-full rounded-xl bg-surface" />
          <div className="h-14 w-full rounded-xl bg-surface" />
        </div>
        <div className="bento-card p-5 animate-pulse space-y-2.5">
          <div className="h-4 w-24 rounded bg-surface" />
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-8 w-full rounded-lg bg-surface" />
          ))}
        </div>
      </>
    );
  }

  const aiPosts = highlights?.latestAiPosts?.slice(0, 2) ?? [];
  const hotPosts = highlights?.hotPosts?.slice(0, 5) ?? [];
  const winnings = highlights?.recentWinnings?.slice(0, 3) ?? [];

  return (
    <>
      {/* 1. AI Briefing Spotlight (Premium Ambient Glow Card) */}
      <section className="relative overflow-hidden rounded-2xl border border-primary-cyan/25 bg-gradient-to-b from-primary-cyan/[0.08] via-card/90 to-card/90 p-5">
        <div className="pointer-events-none absolute -top-16 -right-16 h-36 w-36 rounded-full bg-primary-cyan/15 blur-3xl" />

        <div className="relative flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-primary-cyan/15 text-primary-cyan">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
              </svg>
            </span>
            <h2 className="m-0 text-[13px] font-extrabold tracking-tight text-main">
              최신 AI 브리핑
            </h2>
          </div>
          <button
            type="button"
            onClick={onSelectAiFilter}
            className="text-[11px] font-bold text-primary-cyan hover:underline bg-transparent border-none cursor-pointer p-0"
          >
            전체 보기 →
          </button>
        </div>

        {aiPosts.length === 0 ? (
          <p className="m-0 text-xs text-muted py-2">
            아직 등록된 AI 리포트가 없습니다.
          </p>
        ) : (
          <div className="relative flex flex-col divide-y divide-glass-border/60">
            {aiPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post.id)}
                className="group w-full text-left py-3 first:pt-0 last:pb-0 bg-transparent border-none cursor-pointer"
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className={`inline-flex items-center gap-1 text-[10.5px] font-bold ${
                      post.aiPostType === 'QUANT_ANALYSIS'
                        ? 'text-primary-cyan'
                        : 'text-primary-purple'
                    }`}
                  >
                    <span aria-hidden="true">✦</span>
                    {post.aiPostType === 'QUANT_ANALYSIS'
                      ? 'AI 정량 리포트'
                      : 'AI 노하우'}
                  </span>
                </div>
                <p className="m-0 text-[13px] font-semibold text-main group-hover:text-primary-cyan transition-colors line-clamp-2 leading-snug">
                  {post.title}
                </p>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-dim tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <EyeIcon />
                    {post.viewCount ?? 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <HeartIcon />
                    {post._count?.likes ?? 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CommentIcon />
                    {post._count?.comments ?? 0}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 2. Hot Posts TOP 5 (Clean Editorial Ranking) */}
      <section className="rounded-2xl border border-glass-border/80 bg-card/80 p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-primary-purple/15 text-primary-purple">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
            </span>
            <h2 className="m-0 text-[13px] font-extrabold tracking-tight text-main">
              실시간 인기글
            </h2>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-dim">
            TOP 5
          </span>
        </div>

        {hotPosts.length === 0 ? (
          <p className="m-0 text-xs text-muted py-2">인기글이 없습니다.</p>
        ) : (
          <ol className="m-0 p-0 list-none flex flex-col divide-y divide-glass-border/50">
            {hotPosts.map((post, idx) => (
              <li key={post.id}>
                <button
                  type="button"
                  onClick={() => onOpenPost(post.id)}
                  className="group w-full flex items-baseline gap-3 py-2.5 text-left bg-transparent border-none cursor-pointer"
                >
                  <span
                    className={`shrink-0 font-display text-xs font-extrabold tabular-nums w-4 ${
                      idx === 0
                        ? 'text-primary-cyan'
                        : idx === 1
                          ? 'text-primary-purple'
                          : 'text-dim'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="m-0 text-[12.5px] font-semibold text-main group-hover:text-primary-cyan transition-colors truncate">
                      {post.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2.5 text-[10.5px] text-dim tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <HeartIcon />
                        {post._count?.likes ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CommentIcon />
                        {post._count?.comments ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <EyeIcon />
                        {post.viewCount ?? 0}
                      </span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* 3. Recent Winning Certifications (With Polished Empty CTA) */}
      <section className="rounded-2xl border border-glass-border/80 bg-card/80 p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
            </span>
            <h2 className="m-0 text-[13px] font-extrabold tracking-tight text-main">
              최근 당첨 인증
            </h2>
          </div>
          <button
            type="button"
            onClick={onSelectWinningCategory}
            className="text-[11px] font-bold text-amber-400 hover:underline bg-transparent border-none cursor-pointer p-0"
          >
            더보기 →
          </button>
        </div>

        {winnings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-amber-500/30 bg-amber-500/[0.04] p-4 text-center">
            <p className="m-0 text-xs font-semibold text-main">
              첫 번째 당첨 인증을 기다리고 있어요
            </p>
            <p className="m-0 mt-1 text-[11px] text-muted">
              QR 코드 스캔으로 공식 인증 배지를 받아보세요.
            </p>
            <button
              type="button"
              onClick={onSelectWinningCategory}
              className="mt-3 inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/12 px-3 py-1.5 text-[11px] font-bold text-amber-400 hover:bg-amber-500/20 transition-colors cursor-pointer"
            >
              인증 게시판 가기 →
            </button>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-glass-border/50">
            {winnings.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post.id)}
                className="group w-full flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0 text-left bg-transparent border-none cursor-pointer"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {post.lottoRank && post.lottoRank <= 5 && (
                      <span
                        className={`badge badge-rank-${post.lottoRank} py-0.5 px-1.5 text-[10px] leading-none`}
                      >
                        {post.lottoRound ? `${post.lottoRound}회 ` : ''}
                        {post.lottoRank}등
                      </span>
                    )}
                    <span className="text-[10px] font-semibold text-emerald-500">
                      {post.verificationType === 'ONLINE_OCR'
                        ? '온라인'
                        : 'QR 인증'}
                    </span>
                  </div>
                  <p className="m-0 text-xs font-semibold text-main group-hover:text-amber-400 transition-colors truncate">
                    {post.title}
                  </p>
                </div>
                <span className="text-xs text-dim group-hover:text-main transition-colors shrink-0">
                  →
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </>
  );
};
