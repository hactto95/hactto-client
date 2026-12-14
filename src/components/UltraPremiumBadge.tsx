import React, { useState, useRef, useEffect } from 'react';

interface UltraPremiumBadgeProps {
  className?: string;
  showTooltip?: boolean;
  label?: string;
}

export const UltraPremiumBadge: React.FC<UltraPremiumBadgeProps> = ({
  className = '',
  showTooltip = true,
  label = 'U · PREMIUM',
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
        className={`ultra-premium-badge inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[0.68rem] font-extrabold leading-none tracking-wide whitespace-nowrap shrink-0 select-none ${
          showTooltip ? 'cursor-help hover:brightness-105' : ''
        } transition-all duration-200 ${className}`}
      >
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="shrink-0 opacity-95"
          aria-hidden="true"
        >
          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z" />
        </svg>
        {label && (
          <span className="leading-none translate-y-[0.5px]">{label}</span>
        )}
      </span>

      {showTooltip && hovered && (
        <div className="absolute left-0 bottom-full mb-2 w-68 sm:w-76 max-w-[calc(100vw-32px)] p-3 rounded-xl bg-card border border-slate-300/40 shadow-2xl backdrop-blur-md text-[0.72rem] text-main leading-relaxed z-50 animate-fade-in pointer-events-none">
          <p className="font-bold text-slate-700 dark:text-slate-100 mb-1 flex items-center gap-1.5">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="text-violet-400 shrink-0"
              aria-hidden="true"
            >
              <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z" />
            </svg>
            <span>핵또 U · PREMIUM 구독자 전용 초고도화 알고리즘</span>
          </p>
          <p className="text-muted whitespace-normal">
            이상 감지 국면 적응형(마르코프·Hazard·소프트 페널티)과 시계열
            위상·이월 공명(생존분석·다중 EWMA·이월 전이) 등 정기 구독자 전용
            심층 통계 탐색 엔진입니다. 모든 로또 추첨은 독립 시행이며 당첨을
            보장하지 않습니다.
          </p>
        </div>
      )}
    </div>
  );
};
