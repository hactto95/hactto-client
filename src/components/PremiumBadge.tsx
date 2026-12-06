import React, { useState, useRef, useEffect } from 'react';

interface PremiumBadgeProps {
  className?: string;
  showTooltip?: boolean;
  label?: string;
}

export const PremiumBadge: React.FC<PremiumBadgeProps> = ({
  className = '',
  showTooltip = true,
  label = 'PREMIUM',
}) => {
  const [hovered, setHovered] = useState(false);
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hovered) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (badgeRef.current && !badgeRef.current.contains(e.target as Node)) {
        setHovered(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHovered(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [hovered]);

  return (
    <div
      ref={badgeRef}
      className="relative inline-flex items-center"
      onPointerEnter={(e) => {
        if (showTooltip && e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (showTooltip && e.pointerType === 'mouse') setHovered(false);
      }}
      onClick={(e) => {
        if (!showTooltip) return;
        e.stopPropagation();
        setHovered((prev) => !prev);
      }}
    >
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.68rem] font-extrabold tracking-wide whitespace-nowrap shrink-0 bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-500/20 text-amber-400 border border-amber-400/40 select-none shadow-xs ${
          showTooltip
            ? 'cursor-help hover:border-amber-400/70 hover:from-amber-500/30 hover:to-amber-500/30'
            : ''
        } transition-all duration-200 ${className}`}
      >
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="text-amber-400 shrink-0"
        >
          <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
        </svg>
        {label}
      </span>

      {showTooltip && hovered && (
        <div className="absolute left-0 bottom-full mb-2 w-64 sm:w-72 max-w-[calc(100vw-32px)] p-3 rounded-xl bg-card border border-amber-400/30 shadow-2xl backdrop-blur-md text-[0.72rem] text-main leading-relaxed z-50 animate-fade-in pointer-events-none">
          <p className="font-bold text-amber-400 mb-1 flex items-center gap-1.5">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="text-amber-400 shrink-0"
              aria-hidden="true"
            >
              <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
            </svg>
            <span>핵또 PREMIUM 심층 수학 알고리즘</span>
          </p>
          <p className="text-muted whitespace-normal">
            정보이론(Chow-Liu), 베이지안 사후추론, PageRank 클리크, 스펙트럴
            고유분해, 진화·담금질, MCMC 에너지 샘플링 등 번호 간 고차원 연결
            구조를 정밀 연산하는 고급 알고리즘입니다. 모든 추첨은 독립 시행이며
            당첨을 보장하지 않습니다.
          </p>
        </div>
      )}
    </div>
  );
};
