import { useEffect, useState } from 'react';
import type { GlobalBriefingItem } from '../../types/chatLounge';
import { getLottoBallColorClass } from '../../utils/lottoMessageParser';
import { AiSparkleIcon, InfoCircleIcon } from './LoungeIcons';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DEFAULT_DISCLAIMER =
  'AI 요약은 커뮤니티 토론 정리이며 당첨을 보장하지 않습니다.';

function formatNextSaturdayBriefingCountdown(now: Date = new Date()): string {
  const nowKst = new Date(now.getTime() + KST_OFFSET_MS);
  const day = nowKst.getUTCDay(); // 0=Sun ... 6=Sat
  const daysUntilSat = (6 - day + 7) % 7;

  const targetKst = new Date(nowKst.getTime());
  targetKst.setUTCDate(nowKst.getUTCDate() + daysUntilSat);
  targetKst.setUTCHours(18, 0, 0, 0);

  if (targetKst.getTime() <= nowKst.getTime()) {
    targetKst.setUTCDate(targetKst.getUTCDate() + 7);
  }

  const diffSec = Math.max(
    0,
    Math.floor((targetKst.getTime() - nowKst.getTime()) / 1000),
  );
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;

  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');

  if (d > 0) return `토요일 18:00 브리핑까지 D-${d} · ${hh}:${mm}:${ss}`;
  if (h > 0) return `오늘 18:00 브리핑까지 ${hh}:${mm}:${ss}`;
  return `브리핑 공개 임박 · ${mm}:${ss}`;
}

interface GlobalBriefingBannerProps {
  briefing: GlobalBriefingItem | null;
  loading?: boolean;
  onOpenArchive: () => void;
}

export function GlobalBriefingBanner({
  briefing,
  loading = false,
  onOpenArchive,
}: GlobalBriefingBannerProps) {
  const storageKey = `lounge_briefing_collapsed_${briefing?.round ?? 'teaser'}`;
  const [collapsedOverrides, setCollapsedOverrides] = useState<
    Record<string, boolean>
  >({});
  const [countdown, setCountdown] = useState<string>(() =>
    formatNextSaturdayBriefingCountdown(),
  );

  const isCollapsed = (() => {
    if (storageKey in collapsedOverrides) {
      return collapsedOverrides[storageKey];
    }
    try {
      return localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  })();

  useEffect(() => {
    if (briefing) return;
    const timer = setInterval(() => {
      setCountdown(formatNextSaturdayBriefingCountdown());
    }, 1000);
    return () => clearInterval(timer);
  }, [briefing]);

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    setCollapsedOverrides((prev) => ({ ...prev, [storageKey]: next }));
    try {
      localStorage.setItem(storageKey, String(next));
    } catch {
      // Ignore storage errors
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-glass-border bg-card/80 p-4 animate-pulse">
        <div className="h-4 w-44 rounded bg-surface-hover mb-2" />
        <div className="h-5 w-3/4 rounded bg-surface-hover" />
      </div>
    );
  }

  // Teaser state when no briefing is published yet
  if (!briefing) {
    return (
      <div className="relative overflow-hidden rounded-2xl p-[1px] bg-gradient-to-r from-amber-400/50 via-violet-500/50 to-primary-cyan/50 shadow-glass">
        <div className="rounded-[15px] bg-card/95 backdrop-blur-md px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-amber-500/15 to-violet-500/15 border border-amber-400/30 px-2.5 py-1 text-[0.72rem] font-bold text-amber-600 dark:text-amber-300">
                <AiSparkleIcon className="h-3.5 w-3.5" />
                <span>AI 사회자 종합 브리핑</span>
              </span>
              <span className="truncate text-sm font-bold text-main">
                매주 토요일 18:00 추첨 전 주간 토론 종합 리포트가 공개됩니다
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="rounded-lg bg-surface border border-glass-border px-2.5 py-1 font-mono text-xs font-semibold text-primary-purple">
                {countdown}
              </span>
              <button
                type="button"
                onClick={onOpenArchive}
                className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan"
              >
                회차별 브리핑 보기
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const content = briefing.content;
  const headline = content?.headline || briefing.title;
  const keyPoints = Array.isArray(content?.keyPoints)
    ? content.keyPoints.slice(0, 3)
    : [];
  const topMentioned = Array.isArray(briefing.mentionedNumbers)
    ? briefing.mentionedNumbers.slice(0, 5)
    : [];
  const disclaimer = content?.disclaimer || DEFAULT_DISCLAIMER;

  return (
    <div className="relative overflow-hidden rounded-2xl p-[1px] bg-gradient-to-r from-amber-400/65 via-violet-500/60 to-amber-400/65 shadow-glass">
      <div className="rounded-[15px] bg-card/95 backdrop-blur-md px-4 py-3.5 sm:px-5 sm:py-4">
        {/* Top Row: Badge + Round + Headline + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-amber-500/15 via-violet-500/15 to-amber-500/15 border border-amber-400/40 px-2.5 py-0.5 text-[0.72rem] font-extrabold text-amber-600 dark:text-amber-300">
              <AiSparkleIcon className="h-3.5 w-3.5" />
              <span>AI 사회자 종합 브리핑</span>
            </span>
            <span className="rounded-md bg-violet-500/10 border border-violet-500/25 px-2 py-0.5 text-[0.72rem] font-bold text-violet-600 dark:text-violet-300">
              제 {briefing.round}회차
            </span>
            <span className="text-xs text-dim">{briefing.summaryDate}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenArchive}
              className="cursor-pointer rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs font-bold text-violet-600 transition-colors hover:bg-violet-500/20 dark:text-violet-300"
            >
              회차별 브리핑 보기
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-expanded={!isCollapsed}
              className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2 py-1 text-xs font-semibold text-muted transition-colors hover:bg-surface-hover hover:text-main"
            >
              {isCollapsed ? '펼치기' : '접기'}
            </button>
          </div>
        </div>

        {/* Headline */}
        <h2 className="mt-2 mb-0 text-base sm:text-[1.05rem] font-extrabold text-main leading-snug">
          {headline}
        </h2>

        {/* Collapsible Body */}
        {!isCollapsed && (
          <div className="mt-3 space-y-3">
            {/* TOP 5 Mentioned Numbers */}
            {topMentioned.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-glass-border bg-surface/70 px-3 py-2.5">
                <span className="text-xs font-bold text-muted mr-1">
                  TOP 5 최다 언급 번호
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {topMentioned.map((item) => (
                    <div
                      key={item.number}
                      className="inline-flex items-center gap-1.5 rounded-full border border-glass-border bg-card px-2 py-0.5 shadow-2xs"
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ring-1 ${getLottoBallColorClass(item.number)}`}
                      >
                        {item.number}
                      </span>
                      <span className="text-[0.72rem] font-semibold text-muted pr-1">
                        {item.uniqueUsers}명
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3-line Key Points */}
            {keyPoints.length > 0 && (
              <ul className="m-0 list-none space-y-1.5 p-0">
                {keyPoints.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-[0.84rem] leading-relaxed text-main/90"
                  >
                    <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Disclaimer */}
            <p className="m-0 text-[0.72rem] text-dim flex items-center gap-1.5">
              <InfoCircleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{disclaimer}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
