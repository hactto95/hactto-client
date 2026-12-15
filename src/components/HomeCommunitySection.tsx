import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../utils';
import { trackFunnelEvent } from '../utils/funnel';
import { AiBadge } from './AiBadge';
import type { BoardHighlightsData, BoardPostSummary } from '../types/board';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export const HomeCommunitySection: React.FC = () => {
  const navigate = useNavigate();
  const [highlights, setHighlights] = useState<BoardHighlightsData | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ai' | 'hot'>('ai');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/user/board/highlights`);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.data) {
          const data = json.data as BoardHighlightsData;
          setHighlights(data);
          if (!data.latestAiPosts?.length && data.hotPosts?.length) {
            setActiveTab('hot');
          }
        }
      } catch {
        // Non-blocking dashboard enhancement
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const openPost = (post: BoardPostSummary) => {
    trackFunnelEvent('home_cta_click', { target: `/board?post=${post.id}` });
    navigate(`/board?post=${post.id}&category=${post.category}`);
  };

  if (loading) {
    return (
      <div
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        aria-busy="true"
        aria-label="커뮤니티 하이라이트 로딩 중"
      >
        <div className="bento-card p-5 lg:col-span-7 animate-pulse space-y-3">
          <div className="h-5 w-44 rounded bg-surface" />
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-10 w-full rounded-xl bg-surface" />
          ))}
        </div>
        <div className="bento-card p-5 lg:col-span-5 animate-pulse space-y-3">
          <div className="h-5 w-36 rounded bg-surface" />
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-12 w-full rounded-xl bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  if (!highlights) return null;

  const feedPosts =
    activeTab === 'ai'
      ? highlights.latestAiPosts.slice(0, 4)
      : highlights.hotPosts.slice(0, 5);
  const winnings = highlights.recentWinnings.slice(0, 3);

  return (
    <section
      aria-label="커뮤니티 하이라이트"
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      {/* Left: AI Briefings & Hot Community Posts */}
      <div className="bento-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-glass-border">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary-cyan" />
              <h2 className="m-0 text-base font-bold text-main">
                커뮤니티 · AI 분석 하이라이트
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl bg-surface p-0.5 border border-glass-border">
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border-none cursor-pointer transition-colors ${
                  activeTab === 'ai'
                    ? 'bg-primary-cyan text-white'
                    : 'bg-transparent text-muted hover:text-main'
                }`}
              >
                최신 AI 분석
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('hot')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border-none cursor-pointer transition-colors ${
                  activeTab === 'hot'
                    ? 'bg-primary-purple text-white'
                    : 'bg-transparent text-muted hover:text-main'
                }`}
              >
                실시간 인기글
              </button>
            </div>
          </div>

          {feedPosts.length === 0 ? (
            <p className="m-0 py-8 text-center text-xs text-muted">
              등록된 게시글이 없습니다.
            </p>
          ) : (
            <ul className="m-0 p-0 list-none divide-y divide-glass-border/70">
              {feedPosts.map((post) => (
                <li key={post.id}>
                  <button
                    type="button"
                    onClick={() => openPost(post)}
                    className="group w-full flex items-center justify-between gap-3 py-3 text-left bg-transparent border-none cursor-pointer"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {post.isAi ? (
                          <AiBadge />
                        ) : (
                          <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-bold text-muted">
                            {post.category === 'KNOWHOW'
                              ? '노하우'
                              : post.category === 'WINNING'
                                ? '당첨'
                                : '자유'}
                          </span>
                        )}
                        <span className="text-[11px] text-dim tabular-nums">
                          {formatShortDate(post.createdAt)}
                        </span>
                      </div>
                      <p className="m-0 text-sm font-semibold text-main group-hover:text-primary-cyan transition-colors truncate">
                        {post.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 text-[11px] text-dim tabular-nums">
                      <span className="inline-flex items-center gap-1">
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
                        {post._count?.likes ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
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
                        {post._count?.comments ?? 0}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-glass-border flex items-center justify-between text-xs">
          <span className="text-dim">
            전체 게시글{' '}
            <strong className="text-main tabular-nums">
              {highlights.categoryCounts.ALL.toLocaleString()}
            </strong>
            건
          </span>
          <Link
            to="/board"
            onClick={() =>
              trackFunnelEvent('home_cta_click', { target: '/board' })
            }
            className="font-bold text-primary-cyan no-underline hover:underline"
          >
            커뮤니티 전체 보기 →
          </Link>
        </div>
      </div>

      {/* Right: Recent Winning Certifications & Quick Links */}
      <div className="bento-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-glass-border">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <h2 className="m-0 text-base font-bold text-main">
                최근 당첨 인증
              </h2>
            </div>
            <Link
              to="/board?category=WINNING"
              className="text-xs font-bold text-amber-400 no-underline hover:underline"
            >
              인증 게시판 →
            </Link>
          </div>

          {winnings.length === 0 ? (
            <div className="py-8 text-center">
              <p className="m-0 text-xs text-muted">
                당첨 영수증 QR 인증을 공유하고 행운을 나눠보세요.
              </p>
            </div>
          ) : (
            <div className="mt-3 flex flex-col gap-2.5">
              {winnings.map((post) => {
                const thumb =
                  post.imageUrl || post.attachments?.[0]?.imageUrl || null;
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => openPost(post)}
                    className="group w-full flex items-center gap-3 rounded-xl border border-glass-border bg-surface/60 hover:border-amber-400/40 hover:bg-surface p-2.5 text-left transition-colors cursor-pointer"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={post.title}
                        loading="lazy"
                        className="h-10 w-10 rounded-lg object-cover border border-glass-border shrink-0"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-xs font-extrabold text-amber-400 shrink-0">
                        {post.lottoRank ? `${post.lottoRank}등` : '★'}
                      </div>
                    )}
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
                            ? '온라인 공유'
                            : 'QR 인증'}
                        </span>
                      </div>
                      <p className="m-0 text-xs font-semibold text-main group-hover:text-primary-cyan transition-colors truncate">
                        {post.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-glass-border flex items-center gap-2">
          <Link
            to="/board?category=WINNING"
            className="btn-outline flex-1 text-center rounded-xl py-2 px-3 text-xs font-bold no-underline"
          >
            당첨 인증하기
          </Link>
          <Link
            to="/board?category=KNOWHOW"
            className="btn-outline flex-1 text-center rounded-xl py-2 px-3 text-xs font-semibold no-underline"
          >
            노하우 보기
          </Link>
        </div>
      </div>
    </section>
  );
};
