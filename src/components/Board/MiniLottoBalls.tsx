import React from 'react';
import { getBallStyle } from '../../utils';

export interface MiniLottoBallsProps {
  numbers: number[];
  episode?: number;
  totalLinksCount?: number;
  className?: string;
}

export const MiniLottoBalls: React.FC<MiniLottoBallsProps> = ({
  numbers,
  episode,
  totalLinksCount = 1,
  className = '',
}) => {
  if (!numbers || numbers.length < 6) return null;
  const sorted = [...numbers.slice(0, 6)].sort((a, b) => a - b);
  const extraCount = Math.max(0, totalLinksCount - 1);

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 ${className}`}
      aria-label={`${episode ? `${episode}회 ` : ''}첨부 조합 번호 ${sorted.join(', ')}`}
    >
      {episode && (
        <span className="mr-0.5 rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-bold text-muted tabular-nums">
          {episode}회
        </span>
      )}
      {sorted.map((num, idx) => (
        <span
          key={`${num}-${idx}`}
          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold leading-none tabular-nums shadow-xs ring-1 ring-black/15"
          style={getBallStyle(num)}
        >
          {num}
        </span>
      ))}
      {extraCount > 0 && (
        <span className="ml-0.5 rounded-full border border-primary-cyan/30 bg-primary-cyan/10 px-1.5 py-0.5 text-[11px] font-extrabold text-primary-cyan tabular-nums">
          +{extraCount}
        </span>
      )}
    </div>
  );
};
