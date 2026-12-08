import { useState, useRef, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';

interface MetricTooltipProps {
  title: string;
  description: string;
  align?: 'center' | 'left' | 'right';
  variant?: 'default' | 'inline';
}

interface TooltipCoords {
  top: number;
  left: number;
  placement: 'top' | 'bottom';
}

const TOOLTIP_WIDTH = 264;
const VIEWPORT_PADDING = 12;
const GAP = 8;

/**
 * Accessible portal-based toggletip ('?' icon button).
 * - Opens on hover, focus, or click/tap without triggering parent click/sort handlers.
 * - Renders via createPortal(document.body) so it never clips inside overflow-x/y containers.
 * - Satisfies WCAG 1.4.13 (dismissible via Escape/outside tap, hoverable over content, persistent).
 */
export function MetricTooltip({
  title,
  description,
  align = 'center',
  variant = 'default',
}: MetricTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const tooltipId = useId();

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = tooltipRef.current?.offsetHeight || 110;
    const spaceAbove = rect.top;
    const placement: 'top' | 'bottom' =
      spaceAbove >= estimatedHeight + GAP + VIEWPORT_PADDING ? 'top' : 'bottom';

    let left = rect.left + rect.width / 2 - TOOLTIP_WIDTH / 2;
    if (align === 'left') left = rect.left;
    if (align === 'right') left = rect.right - TOOLTIP_WIDTH;

    const maxLeft = window.innerWidth - TOOLTIP_WIDTH - VIEWPORT_PADDING;
    left = Math.max(VIEWPORT_PADDING, Math.min(left, maxLeft));

    const top =
      placement === 'top'
        ? Math.max(VIEWPORT_PADDING, rect.top - estimatedHeight - GAP)
        : Math.min(
            window.innerHeight - estimatedHeight - VIEWPORT_PADDING,
            rect.bottom + GAP,
          );

    setCoords({ top, left, placement });
  }, [align]);

  const openTooltip = useCallback(() => {
    clearCloseTimer();
    setOpen(true);
  }, [clearCloseTimer]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 120);
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        triggerRef.current?.contains(target) ||
        tooltipRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleScrollOrResize = () => updatePosition();

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, {
      passive: true,
    });
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${title} 설명 보기`}
        aria-expanded={open}
        aria-controls={open ? tooltipId : undefined}
        onClick={(e) => {
          e.stopPropagation();
          clearCloseTimer();
          setOpen((prev) => !prev);
        }}
        onMouseEnter={openTooltip}
        onMouseLeave={scheduleClose}
        onFocus={openTooltip}
        onBlur={scheduleClose}
        className={
          variant === 'inline'
            ? 'inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border border-current/60 bg-transparent text-[0.62rem] leading-none font-bold text-current opacity-85 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-cyan'
            : 'inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border border-glass-border bg-surface text-[0.62rem] leading-none font-bold text-muted transition-colors hover:border-primary-cyan/50 hover:text-primary-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-cyan'
        }
      >
        ?
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleClose}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: TOOLTIP_WIDTH,
            }}
            className="z-[1100] rounded-xl border border-glass-border bg-card/98 p-3 text-left text-[0.73rem] leading-relaxed text-muted shadow-2xl backdrop-blur-md"
          >
            <div className="mb-1 text-xs font-bold text-main">{title}</div>
            <p className="m-0 text-muted">{description}</p>
          </div>,
          document.body,
        )}
    </>
  );
}
