import { useEffect, useState } from 'react';
import {
  ACHIEVEMENTS_UNLOCKED_EVENT,
  type AchievementDefinition,
} from '../../services/workspaceApi';
import { parseEquippedBadge, TIER_STYLES } from './badgeMeta';

export function BadgeEmblemIcon({
  badgeKey,
  size = 18,
}: {
  badgeKey: string;
  size?: number;
}) {
  const baseKey = badgeKey.split(':')[0];
  switch (baseKey) {
    case 'WEEKLY_ROUTINE':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2v4" />
          <path d="m16.2 7.8 2.9-2.9" />
          <path d="M18 12h4" />
          <path d="m16.2 16.2 2.9 2.9" />
          <path d="M12 18v4" />
          <path d="m4.9 19.1 2.9-2.9" />
          <path d="M2 12h4" />
          <path d="m4.9 4.9 2.9 2.9" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'BALANCED_DESIGNER':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3v18" />
          <path d="m5 7 7-2 7 2" />
          <path d="m3 14 2-7 2 7a2 2 0 0 1-4 0Z" />
          <path d="m17 14 2-7 2 7a2 2 0 0 1-4 0Z" />
        </svg>
      );
    case 'PURCHASE_PLANNER':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case 'BACKTEST_BIG_WIN':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'BACKTEST_HIGH_RANK':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
        </svg>
      );
    case 'REAL_WIN_RECAP':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      );
    case 'NEAR_MISS_COLLECTOR':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2Z" />
        </svg>
      );
  }
}

export function EquippedBadgeChip({
  badgeKey,
  compact = false,
}: {
  badgeKey: string | null | undefined;
  compact?: boolean;
}) {
  const parsed = parseEquippedBadge(badgeKey);
  if (!parsed) return null;
  const style = TIER_STYLES[parsed.tier];

  return (
    <span
      title={`${parsed.title} (${style.label})`}
      className={`inline-flex items-center gap-1 rounded-full border font-bold ${style.badgeClass} ${
        compact ? 'px-2 py-0.5 text-[0.68rem]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <BadgeEmblemIcon badgeKey={parsed.key} size={compact ? 12 : 14} />
      <span>{parsed.title}</span>
      <span className="text-[0.62rem] opacity-85">· {style.label}</span>
    </span>
  );
}

export function EquippedBadgeIconOnly({
  badgeKey,
}: {
  badgeKey: string | null | undefined;
}) {
  const parsed = parseEquippedBadge(badgeKey);
  if (!parsed) return null;
  const style = TIER_STYLES[parsed.tier];
  const isPlatinum = parsed.tier === 'PLATINUM';

  return (
    <span
      title={`${parsed.title} (${style.label})`}
      aria-label={`${parsed.title} (${style.label}) 배지`}
      className={
        isPlatinum
          ? 'ultra-premium-badge inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-1 ring-white/60 shadow-[0_0_12px_rgba(192,132,252,0.65),0_0_5px_rgba(56,189,248,0.5)]'
          : `inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${style.circleClass}`
      }
    >
      <BadgeEmblemIcon badgeKey={parsed.key} size={isPlatinum ? 12 : 11} />
    </span>
  );
}

export function AchievementToast() {
  const [queue, setQueue] = useState<AchievementDefinition[]>([]);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<AchievementDefinition[]>;
      if (Array.isArray(custom.detail) && custom.detail.length > 0) {
        setQueue((prev) => [...prev, ...custom.detail]);
      }
    };
    window.addEventListener(ACHIEVEMENTS_UNLOCKED_EVENT, handler);
    return () =>
      window.removeEventListener(ACHIEVEMENTS_UNLOCKED_EVENT, handler);
  }, []);

  useEffect(() => {
    if (queue.length === 0) return;
    const timer = window.setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [queue]);

  const current = queue[0];
  if (!current) return null;

  const style = TIER_STYLES[current.tier];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 w-[min(92vw,340px)] animate-fade-in"
    >
      <div
        className={`flex items-center gap-3 rounded-2xl border bg-card/95 p-4 shadow-xl backdrop-blur-xl ${style.cardClass}`}
      >
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${style.circleClass}`}
        >
          <BadgeEmblemIcon badgeKey={current.key} size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <span
            className={`text-[0.68rem] font-extrabold uppercase tracking-wider ${style.text}`}
          >
            {style.label} 등급 달성
          </span>
          <p className="mt-0.5 truncate text-sm font-bold text-main">
            {current.title}
          </p>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted">
            {current.description}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setQueue((prev) => prev.slice(1))}
          aria-label="알림 닫기"
          className="cursor-pointer rounded-lg border-none bg-transparent p-1 text-muted hover:bg-surface-hover hover:text-main"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
