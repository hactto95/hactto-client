import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PostArchiveLinkItem } from '../../types/board';
import { getBallStyle } from '../../utils';
import { ArchiveBadge } from '../Archive/ArchiveBadge';
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  TrashIcon,
} from '../Archive/ArchiveIcons';

export interface PostArchiveLinkCardProps {
  item: PostArchiveLinkItem;
  removable?: boolean;
  onRemove?: () => void;
  onCopyNumbers?: (numbers: number[]) => void;
}

const UNMATCHED_BALL_STYLE: React.CSSProperties = {
  background: 'transparent',
  border: '1.5px dashed var(--border-glass-strong)',
  color: 'var(--text-dim)',
  boxShadow: 'none',
  textShadow: 'none',
};

export const PostArchiveLinkCard: React.FC<PostArchiveLinkCardProps> = ({
  item,
  removable = false,
  onRemove,
  onCopyNumbers,
}) => {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const sorted = useMemo(
    () => [...item.numbers.slice(0, 6)].sort((a, b) => a - b),
    [item.numbers],
  );

  const displayTitle =
    item.alias ||
    item.algorithmName ||
    (item.itemType === 'ALGORITHM' ? '알고리즘 예측' : '개인 분석');

  const hasMatchResult =
    item.matchResult !== null && item.matchResult !== undefined;

  const matchedSet = useMemo(
    () => (hasMatchResult ? new Set(item.matchResult!.matchedNumbers) : null),
    [hasMatchResult, item.matchResult],
  );

  const bonusNumber = useMemo(() => {
    if (
      hasMatchResult &&
      Array.isArray(item.matchResult!.winningNumbers) &&
      item.matchResult!.winningNumbers.length >= 7
    ) {
      return item.matchResult!.winningNumbers[6];
    }
    return null;
  }, [hasMatchResult, item.matchResult]);

  const rankBadge = useMemo(() => {
    if (item.matchResult === undefined) return null;
    if (item.matchResult === null) {
      return {
        label: '추첨 대기',
        className: 'bg-slate-500/12 text-muted border-glass-border',
      };
    }
    if (item.matchResult.rank >= 1 && item.matchResult.rank <= 5) {
      return {
        label: `${item.matchResult.rank}등 당첨`,
        className:
          'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/35',
      };
    }
    return {
      label: '미당첨',
      className: 'bg-surface text-dim border-glass-border',
    };
  }, [item.matchResult]);

  const handleCopy = async () => {
    const text = sorted.join(', ');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
      onCopyNumbers?.(sorted);
    } catch {
      onCopyNumbers?.(sorted);
    }
  };

  const handleImportToAnalyze = () => {
    const params = new URLSearchParams({
      numbers: sorted.join(','),
      episode: String(item.episode),
    });
    navigate(`/analyze?${params.toString()}`, {
      state: {
        prefillNumbers: sorted,
        prefillEpisode: item.episode,
        prefillGameA: sorted,
        prefillSourceLabel: `${item.episode}회 ${displayTitle}`,
      },
    });
  };

  return (
    <div className="rounded-2xl bg-surface/80 border border-glass-border p-3.5 sm:p-4 flex flex-col gap-3 transition-colors">
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center flex-wrap gap-1.5 min-w-0 flex-1">
          <span className="px-2 py-0.5 rounded-md bg-card border border-glass-border text-[0.7rem] font-extrabold text-muted tabular-nums whitespace-nowrap shrink-0">
            {item.episode}회
          </span>
          <ArchiveBadge
            itemType={item.itemType}
            isPremium={item.isPremium}
            compact
          />
          <span className="text-xs sm:text-sm font-bold text-main truncate max-w-full">
            {displayTitle}
          </span>
          {rankBadge && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[0.68rem] font-extrabold whitespace-nowrap shrink-0 ${rankBadge.className}`}
            >
              {rankBadge.label}
            </span>
          )}
        </div>

        {removable && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <TrashIcon size={13} />
            <span>제거</span>
          </button>
        )}
      </div>

      {/* Middle Row: 6 Sorted Balls */}
      <div className="flex items-center flex-nowrap gap-1.5 overflow-x-auto py-0.5">
        {sorted.map((n) => {
          if (hasMatchResult) {
            const isMainMatched = matchedSet!.has(n);
            const isBonusMatched = !isMainMatched && bonusNumber === n;

            if (isMainMatched) {
              return (
                <span
                  key={n}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold tabular-nums shrink-0 ring-2 ring-amber-400 scale-105 shadow-md"
                  style={getBallStyle(n)}
                >
                  {n}
                </span>
              );
            }

            if (isBonusMatched) {
              return (
                <span
                  key={n}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold tabular-nums shrink-0 ring-2 ring-purple-400 scale-105 shadow-md"
                  style={getBallStyle(n)}
                >
                  {n}
                </span>
              );
            }

            return (
              <span
                key={n}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold tabular-nums shrink-0 opacity-70"
                style={UNMATCHED_BALL_STYLE}
              >
                {n}
              </span>
            );
          }

          return (
            <span
              key={n}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold tabular-nums shrink-0"
              style={getBallStyle(n)}
            >
              {n}
            </span>
          );
        })}
      </div>

      {/* Action Row (Read-Only View) */}
      {!removable && (
        <div className="flex items-center flex-wrap gap-2 pt-1 border-t border-glass-border/60">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-main bg-card hover:bg-surface-hover border border-glass-border transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <CheckIcon size={13} className="text-emerald-500" />
                <span className="text-emerald-500">복사됨!</span>
              </>
            ) : (
              <>
                <CopyIcon size={13} />
                <span>번호 복사</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleImportToAnalyze}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold text-primary-cyan bg-primary-cyan/10 hover:bg-primary-cyan/20 border border-primary-cyan/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>내 분석으로 가져오기</span>
            <ArrowRightIcon size={13} />
          </button>
        </div>
      )}
    </div>
  );
};
