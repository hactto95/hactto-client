import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchChatDashboardWidget } from '../../services/chatLoungeApi';
import type { ChatDashboardWidgetData } from '../../types/chatLounge';
import { trackFunnelEvent } from '../../utils/funnel';
import { getLottoBallColorClass } from '../../utils/lottoMessageParser';
import { dispatchOpenLiveLounge } from './liveLoungeEvents';

export const HomeLoungeWidget: React.FC = () => {
  const [data, setData] = useState<ChatDashboardWidgetData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetchChatDashboardWidget();
        if (!cancelled) {
          setData(res);
        }
      } catch {
        // Non-blocking widget: gracefully hide if lounge API is unavailable
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <section
        aria-busy="true"
        aria-label="실시간 로또 토론방 로딩 중"
        className="bento-card p-5 sm:p-6 animate-pulse"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-48 rounded-lg bg-surface" />
          <div className="h-7 w-32 rounded-xl bg-surface" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-32 rounded-2xl bg-surface lg:col-span-5" />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:col-span-7">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-32 rounded-2xl bg-surface" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!data) return null;

  const topRooms = (data.topRooms || []).slice(0, 3);
  const briefing = data.latestBriefing;
  const topNumbers = (briefing?.mentionedNumbers || []).slice(0, 5);

  return (
    <section
      aria-label="실시간 로또 토론방"
      className="bento-card relative overflow-hidden p-5 sm:p-6"
    >
      <div className="pointer-events-none absolute -top-20 -right-20 h-52 w-52 rounded-full bg-primary-cyan/8 blur-3xl" />

      {/* Header */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-glass-border pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="m-0 text-base font-extrabold text-main sm:text-lg">
            실시간 로또 토론방
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-rose-400 ring-1 ring-rose-500/30">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
            LIVE
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-400 tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {data.totalOnlineCount.toLocaleString()}명 참여 중
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            trackFunnelEvent('home_cta_click', { target: '/lounge' });
            dispatchOpenLiveLounge();
          }}
          className="btn-submit inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
        >
          로또 토론방 입장하기 →
        </button>
      </div>

      {/* Body Grid */}
      <div className="relative mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Latest AI Moderator Briefing + TOP 5 Mentioned Balls */}
        <div className="flex flex-col justify-between rounded-2xl border border-glass-border bg-surface/70 p-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary-purple/15 px-2 py-0.5 text-[11px] font-bold text-primary-purple">
                AI 사회자 브리핑
              </span>
              {briefing && (
                <span className="text-[11px] font-semibold text-dim tabular-nums">
                  제 {briefing.round}회 · {briefing.summaryDate}
                </span>
              )}
            </div>

            {briefing ? (
              <>
                <p className="mt-2.5 mb-0 text-sm font-bold leading-snug text-main line-clamp-2">
                  {briefing.headline || briefing.title}
                </p>

                {topNumbers.length > 0 && (
                  <div className="mt-3">
                    <span className="block text-[11px] font-semibold text-dim">
                      토론 최다 언급 번호 TOP {topNumbers.length}
                    </span>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {topNumbers.map((item) => (
                        <div
                          key={item.number}
                          className="inline-flex items-center gap-1 rounded-full border border-glass-border bg-card/80 py-0.5 pl-0.5 pr-2"
                        >
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold ring-1 ${getLottoBallColorClass(item.number)}`}
                          >
                            {item.number}
                          </span>
                          <span className="text-[11px] font-semibold text-muted tabular-nums">
                            {item.uniqueUsers}명
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="mt-3 space-y-1.5">
                <p className="m-0 text-sm font-bold text-main">
                  매일 밤 23시 · 토요일 18시 AI 사회자 요약
                </p>
                <p className="m-0 text-xs leading-relaxed text-muted">
                  토론방에서 회원들이 언급한 #번호와 조합 흐름을 AI 사회자가
                  자동 집계해 브리핑합니다.
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 pt-2.5 border-t border-glass-border/70 flex items-center justify-between text-[11px] text-dim">
            <span>고유 참여자 기준 자동 집계</span>
            <Link
              to="/guide/lounge-guide"
              className="font-semibold text-primary-cyan no-underline hover:underline"
            >
              이용 가이드 →
            </Link>
          </div>
        </div>

        {/* Right: Top 3 Active Topic Rooms */}
        <div className="flex flex-col gap-2.5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted">
              지금 활발한 주제 토론방 TOP {Math.max(topRooms.length, 1)}
            </span>
            <span className="text-[11px] text-dim">
              클릭하면 해당 방으로 바로 입장합니다
            </span>
          </div>

          {topRooms.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-2xl border border-glass-border bg-surface/60 p-6 text-center text-xs text-muted">
              현재 활성화된 주제 토론방을 준비 중입니다.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 flex-1">
              {topRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => {
                    trackFunnelEvent('home_cta_click', {
                      target: `/lounge?room=${room.id}`,
                    });
                    dispatchOpenLiveLounge(room.id);
                  }}
                  className="group flex flex-col justify-between rounded-2xl border border-glass-border bg-surface/70 p-3.5 text-left transition-all hover:border-primary-cyan/40 hover:bg-surface cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex max-w-[70%] truncate rounded-md bg-primary-cyan/10 px-2 py-0.5 text-[10px] font-bold text-primary-cyan">
                        #{room.topicTag}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-emerald-400 tabular-nums">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {room.onlineCount}명
                      </span>
                    </div>
                    <h3 className="mt-2 mb-0 text-sm font-bold text-main transition-colors group-hover:text-primary-cyan line-clamp-1">
                      {room.title}
                    </h3>
                    <p className="mt-1 mb-0 text-[11px] leading-relaxed text-muted line-clamp-2">
                      {room.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-glass-border/60 pt-2 text-[11px] text-dim">
                    <span className="tabular-nums">
                      오늘 {room.messageCountToday.toLocaleString()}건
                    </span>
                    <span className="font-semibold text-primary-cyan group-hover:translate-x-0.5 transition-transform">
                      입장 →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
