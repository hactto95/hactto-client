import React from 'react';
import { CrownIcon, ScanChartIcon, SparklesIcon } from './ArchiveIcons';
import type { ArchiveItemType } from '../../types/archive';

interface ArchiveBadgeProps {
  itemType: ArchiveItemType;
  isPremium?: boolean;
  compact?: boolean;
}

export const ArchiveBadge: React.FC<ArchiveBadgeProps> = ({
  itemType,
  isPremium = false,
  compact = false,
}) => {
  const isAlgorithm = itemType === 'ALGORITHM';

  return (
    <span className="inline-flex items-center gap-1 shrink-0">
      <span
        className={`inline-flex items-center gap-1 rounded-full border font-bold tracking-tight whitespace-nowrap ${
          compact ? 'px-2 py-0.5 text-[0.65rem]' : 'px-2.5 py-0.5 text-[0.7rem]'
        } ${
          isAlgorithm
            ? 'bg-primary-cyan/12 text-primary-cyan border-primary-cyan/30'
            : 'bg-primary-purple/12 text-primary-purple border-primary-purple/30'
        }`}
      >
        {isAlgorithm ? (
          <SparklesIcon size={compact ? 11 : 12} />
        ) : (
          <ScanChartIcon size={compact ? 11 : 12} />
        )}
        <span>{isAlgorithm ? '생성' : '분석'}</span>
      </span>
      {isPremium && (
        <span
          title="PREMIUM"
          aria-label="PREMIUM"
          className={`inline-flex items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-500 shrink-0 ${
            compact ? 'h-5 w-5' : 'h-5.5 w-5.5'
          }`}
        >
          <CrownIcon size={compact ? 11 : 12} />
        </span>
      )}
    </span>
  );
};
