import React from 'react';
import {
  CrownIcon,
  ScanChartIcon,
  SparklesIcon,
  UltraBadgeIcon,
} from './ArchiveIcons';
import type { ArchiveItemType } from '../../types/archive';

interface ArchiveBadgeProps {
  itemType: ArchiveItemType;
  isPremium?: boolean;
  isUltraPremium?: boolean;
  isScanned?: boolean;
  compact?: boolean;
}

export const ArchiveBadge: React.FC<ArchiveBadgeProps> = ({
  itemType,
  isPremium = false,
  isUltraPremium = false,
  isScanned = false,
  compact = false,
}) => {
  const isAlgorithm = itemType === 'ALGORITHM';
  const showScanned = !isAlgorithm && isScanned;

  return (
    <span className="inline-flex items-center gap-1 shrink-0">
      <span
        className={`inline-flex items-center gap-1 rounded-full border font-bold tracking-tight whitespace-nowrap ${
          compact ? 'px-2 py-0.5 text-[0.65rem]' : 'px-2.5 py-0.5 text-[0.7rem]'
        } ${
          isAlgorithm
            ? 'bg-primary-cyan/12 text-primary-cyan border-primary-cyan/30'
            : showScanned
              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-primary-purple/12 text-primary-purple border-primary-purple/30'
        }`}
      >
        {isAlgorithm ? (
          <SparklesIcon size={compact ? 11 : 12} />
        ) : showScanned ? (
          <svg
            width={compact ? 11 : 12}
            height={compact ? 11 : 12}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
          >
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <path d="M14 14h3v3h-3z" />
            <path d="M17 17h4v4h-4z" />
          </svg>
        ) : (
          <ScanChartIcon size={compact ? 11 : 12} />
        )}
        <span>{isAlgorithm ? '생성' : showScanned ? '스캔' : '분석'}</span>
      </span>
      {isUltraPremium ? (
        <span
          title="U · PREMIUM"
          aria-label="U · PREMIUM"
          className={`ultra-premium-badge-circle inline-flex items-center justify-center rounded-full shrink-0 ${
            compact ? 'h-5 w-5' : 'h-5.5 w-5.5'
          }`}
        >
          <UltraBadgeIcon size={compact ? 11 : 12} />
        </span>
      ) : (
        isPremium && (
          <span
            title="PREMIUM"
            aria-label="PREMIUM"
            className={`inline-flex items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-500 shrink-0 ${
              compact ? 'h-5 w-5' : 'h-5.5 w-5.5'
            }`}
          >
            <CrownIcon size={compact ? 11 : 12} />
          </span>
        )
      )}
    </span>
  );
};
