import React, { useEffect, useRef, useState } from 'react';

interface AdminDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (ymd: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatYmd(year: number, monthIdx: number, day: number): string {
  return `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`;
}

function getKstYmd(offsetDays = 0): string {
  const kst = new Date(
    Date.now() + KST_OFFSET_MS + offsetDays * 24 * 60 * 60 * 1000,
  );
  return formatYmd(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
}

function parseYmd(ymd: string): { year: number; monthIdx: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (match) {
    return {
      year: Number(match[1]),
      monthIdx: Number(match[2]) - 1,
    };
  }
  const fallback = getKstYmd(0).split('-').map(Number);
  return {
    year: fallback[0],
    monthIdx: fallback[1] - 1,
  };
}

function buildCalendarCells(year: number, monthIdx: number) {
  const firstDayOfWeek = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const cells: Array<{ day: number | null; ymd: string | null }> = [];

  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push({ day: null, ymd: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, ymd: formatYmd(year, monthIdx, d) });
  }
  return cells;
}

export const AdminDatePicker: React.FC<AdminDatePickerProps> = ({
  value,
  onChange,
  label,
  placeholder = '날짜 선택',
  disabled = false,
}) => {
  const { year, monthIdx } = parseYmd(value);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [viewYear, setViewYear] = useState(year);
  const [viewMonth, setViewMonth] = useState(monthIdx);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!calendarOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setCalendarOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setCalendarOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [calendarOpen]);

  const toggleCalendar = () => {
    if (disabled) return;
    if (!calendarOpen) {
      setViewYear(year);
      setViewMonth(monthIdx);
    }
    setCalendarOpen((prev) => !prev);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleSelectDate = (ymd: string) => {
    onChange(ymd);
    setCalendarOpen(false);
  };

  const todayYmd = getKstYmd(0);
  const yesterdayYmd = getKstYmd(-1);
  const cells = buildCalendarCells(viewYear, viewMonth);

  return (
    <div ref={popoverRef} className="relative inline-block">
      <button
        type="button"
        disabled={disabled}
        onClick={toggleCalendar}
        className={`h-8 px-3 rounded-lg bg-card border text-xs flex items-center justify-between gap-2.5 cursor-pointer transition-colors disabled:opacity-50 ${
          calendarOpen
            ? 'border-primary-cyan text-main shadow-[0_0_0_2px_rgba(0,240,255,0.15)]'
            : 'border-glass-border hover:border-primary-cyan/50 text-main'
        }`}
      >
        <span className="flex items-center gap-2 whitespace-nowrap">
          {label && (
            <span className="text-[11px] font-semibold text-dim">{label}</span>
          )}
          <span
            className={value ? 'font-mono font-bold text-main' : 'text-muted'}
          >
            {value ? value.replace(/-/g, '. ') : placeholder}
          </span>
        </span>
        <svg
          className="w-3.5 h-3.5 text-primary-cyan shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {/* Custom Glassmorphism Calendar Popover (matches AdminDateTimePicker) */}
      {calendarOpen && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-[268px] bg-card border border-primary-cyan/40 rounded-xl shadow-2xl p-3 select-none">
          <div className="flex items-center justify-between mb-2.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="w-7 h-7 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-main text-xs font-bold cursor-pointer flex items-center justify-center"
            >
              ‹
            </button>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold text-main">
                {viewYear}년 {viewMonth + 1}월
              </span>
              <button
                type="button"
                onClick={() => {
                  const p = parseYmd(yesterdayYmd);
                  setViewYear(p.year);
                  setViewMonth(p.monthIdx);
                  handleSelectDate(yesterdayYmd);
                }}
                className="px-1.5 py-0.5 rounded bg-surface hover:bg-surface-hover border border-glass-border text-[10px] font-bold text-dim hover:text-main cursor-pointer"
              >
                어제
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = parseYmd(todayYmd);
                  setViewYear(p.year);
                  setViewMonth(p.monthIdx);
                  handleSelectDate(todayYmd);
                }}
                className="px-1.5 py-0.5 rounded bg-primary-cyan/15 border border-primary-cyan/30 text-[10px] font-bold text-primary-cyan cursor-pointer"
              >
                오늘
              </button>
            </div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="w-7 h-7 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-main text-xs font-bold cursor-pointer flex items-center justify-center"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((w, idx) => (
              <div
                key={w}
                className={`text-center text-[10px] font-bold py-0.5 ${
                  idx === 0
                    ? 'text-error'
                    : idx === 6
                      ? 'text-primary-cyan'
                      : 'text-muted'
                }`}
              >
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              if (!cell.day || !cell.ymd) {
                return <div key={`empty-${idx}`} className="h-7" />;
              }
              const isSelected = cell.ymd === value;
              const isToday = cell.ymd === todayYmd;
              const dayOfWeek = idx % 7;
              return (
                <button
                  key={cell.ymd}
                  type="button"
                  onClick={() => handleSelectDate(cell.ymd!)}
                  className={`h-7 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors flex items-center justify-center ${
                    isSelected
                      ? 'bg-primary-cyan text-slate-950 border-primary-cyan font-extrabold shadow-sm'
                      : isToday
                        ? 'bg-primary-cyan/15 text-primary-cyan border-primary-cyan/50'
                        : dayOfWeek === 0
                          ? 'bg-transparent border-transparent text-error/90 hover:bg-surface-hover'
                          : dayOfWeek === 6
                            ? 'bg-transparent border-transparent text-primary-cyan/90 hover:bg-surface-hover'
                            : 'bg-transparent border-transparent text-main hover:bg-surface-hover'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
