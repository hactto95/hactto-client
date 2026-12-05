import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TruncatedTooltipTextProps {
  text: string;
  className?: string;
}

/**
 * Displays truncated text (`...`) and shows a floating full-name tooltip
 * on mouse hover ONLY when the text is actually overflowing.
 */
export const TruncatedTooltipText: React.FC<TruncatedTooltipTextProps> = ({
  text,
  className = '',
}) => {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{
    top: number;
    left: number;
    alignRight: boolean;
  } | null>(null);

  const handleMouseEnter = () => {
    const el = spanRef.current;
    if (!el) return;
    if (el.scrollWidth <= el.clientWidth + 1) return;
    const rect = el.getBoundingClientRect();
    const alignRight = rect.left > window.innerWidth * 0.6;
    setTooltipPos({
      top: rect.top - 8,
      left: alignRight ? rect.right : rect.left,
      alignRight,
    });
  };

  const handleMouseLeave = () => {
    setTooltipPos(null);
  };

  return (
    <>
      <span
        ref={spanRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`truncate block ${className}`}
      >
        {text}
      </span>
      {tooltipPos &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: `${tooltipPos.top}px`,
              left: `${tooltipPos.left}px`,
              transform: tooltipPos.alignRight
                ? 'translate(-100%, -100%)'
                : 'translate(0, -100%)',
              zIndex: 1300,
              pointerEvents: 'none',
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-slate-50 text-xs font-semibold border border-primary-cyan/40 shadow-lg whitespace-nowrap max-w-[320px]"
          >
            {text}
          </div>,
          document.body,
        )}
    </>
  );
};
