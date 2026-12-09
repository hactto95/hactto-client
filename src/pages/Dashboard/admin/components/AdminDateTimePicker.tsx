import React, { useEffect, useRef, useState } from 'react';
import { CustomSelect } from '../../../../components/CustomSelect';

interface PresetOption {
  label: string;
  addHours: number;
}

interface AdminDateTimePickerProps {
  value: string; // ISO string or empty ''
  onChange: (isoOrEmpty: string) => void;
  presets?: PresetOption[];
  placeholder?: string;
  disabled?: boolean;
}

const DEFAULT_PRESETS: PresetOption[] = [
  { label: '+1시간', addHours: 1 },
  { label: '+6시간', addHours: 6 },
  { label: '+24시간', addHours: 24 },
  { label: '+7일', addHours: 24 * 7 },
  { label: '+30일', addHours: 24 * 30 },
];

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  value: String(i).padStart(2, '0'),
  label: `${String(i).padStart(2, '0')}시`,
}));

const MINUTE_OPTIONS = ['00', '10', '15', '20', '30', '40', '45', '50'].map(
  (m) => ({
    value: m,
    label: `${m}분`,
  }),
);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatYmd(year: number, monthIdx: number, day: number): string {
  return `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`;
}

function getTodayYmd(): string {
  const now = new Date();
  return formatYmd(now.getFullYear(), now.getMonth(), now.getDate());
}

function toLocalParts(iso: string): {
  dateStr: string;
  hour: string;
  minute: string;
  year: number;
  monthIdx: number;
} {
  const fallback = new Date();
  if (!iso) {
    return {
      dateStr: '',
      hour: '00',
      minute: '00',
      year: fallback.getFullYear(),
      monthIdx: fallback.getMonth(),
    };
  }
  const d = new Date(iso);
  if (isNaN(d.getTime())) {
    return {
      dateStr: '',
      hour: '00',
      minute: '00',
      year: fallback.getFullYear(),
      monthIdx: fallback.getMonth(),
    };
  }
  const rawMin = d.getMinutes();
  const closestMin = MINUTE_OPTIONS.reduce((prev, cur) =>
    Math.abs(Number(cur.value) - rawMin) < Math.abs(Number(prev.value) - rawMin)
      ? cur
      : prev,
  ).value;
  return {
    dateStr: formatYmd(d.getFullYear(), d.getMonth(), d.getDate()),
    hour: pad2(d.getHours()),
    minute: closestMin,
    year: d.getFullYear(),
    monthIdx: d.getMonth(),
  };
}

function buildIso(dateStr: string, hour: string, minute: string): string {
  if (!dateStr) return '';
  const local = new Date(`${dateStr}T${hour}:${minute}:00`);
  if (isNaN(local.getTime())) return '';
  return local.toISOString();
}

function computePresetIso(addHours: number): string {
  const target = new Date(Date.now() + addHours * 3600 * 1000);
  target.setSeconds(0, 0);
  const roundedMin = Math.round(target.getMinutes() / 10) * 10;
  target.setMinutes(roundedMin === 60 ? 50 : roundedMin);
  return target.toISOString();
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

export const AdminDateTimePicker: React.FC<AdminDateTimePickerProps> = ({
  value,
  onChange,
  presets = DEFAULT_PRESETS,
  placeholder = '일시 미지정',
  disabled = false,
}) => {
  const { dateStr, hour, minute, year, monthIdx } = toLocalParts(value);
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

  const applyPreset = (addHours: number) => {
    if (disabled) return;
    onChange(computePresetIso(addHours));
  };

  const handleSelectDate = (ymd: string) => {
    onChange(buildIso(ymd, hour, minute));
    setCalendarOpen(false);
  };

  const handleHourChange = (nextHour: string) => {
    if (disabled) return;
    const baseDate = dateStr || getTodayYmd();
    onChange(buildIso(baseDate, nextHour, minute));
  };

  const handleMinuteChange = (nextMinute: string) => {
    if (disabled) return;
    const baseDate = dateStr || getTodayYmd();
    onChange(buildIso(baseDate, hour, nextMinute));
  };

  const todayYmd = getTodayYmd();
  const cells = buildCalendarCells(viewYear, viewMonth);

  return (
    <div
      className={`flex flex-col gap-2 w-full ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      }`}
    >
      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            disabled={disabled}
            onClick={() => applyPreset(p.addHours)}
            className="px-2.5 py-1 rounded-md bg-card hover:bg-primary-cyan/15 border border-glass-border hover:border-primary-cyan/40 text-[0.7rem] font-semibold text-dim hover:text-primary-cyan cursor-pointer transition-colors whitespace-nowrap"
          >
            {p.label}
          </button>
        ))}
        {value && !disabled && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="px-2 py-1 rounded-md bg-transparent hover:bg-error/15 border border-glass-border hover:border-error/40 text-[0.7rem] text-muted hover:text-error cursor-pointer transition-colors whitespace-nowrap"
          >
            초기화
          </button>
        )}
      </div>

      {/* Custom Calendar Trigger + Hour + Minute */}
      <div className="flex flex-wrap items-center gap-2">
        <div ref={popoverRef} className="relative flex-1 min-w-[156px]">
          <button
            type="button"
            disabled={disabled}
            onClick={toggleCalendar}
            className={`w-full h-9 px-3 rounded-lg bg-card border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              calendarOpen
                ? 'border-primary-cyan text-main shadow-[0_0_0_2px_rgba(0,240,255,0.15)]'
                : 'border-glass-border hover:border-primary-cyan/50 text-main'
            }`}
          >
            <span className={dateStr ? 'font-mono text-main' : 'text-muted'}>
              {dateStr ? dateStr.replace(/-/g, '. ') : '날짜 선택'}
            </span>
            <svg
              className="w-3.5 h-3.5 text-primary-cyan shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </button>

          {/* Custom Glassmorphism Calendar Popover */}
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
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-main">
                    {viewYear}년 {viewMonth + 1}월
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setViewYear(now.getFullYear());
                      setViewMonth(now.getMonth());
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
                  const isSelected = cell.ymd === dateStr;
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

        <CustomSelect
          value={hour}
          onChange={handleHourChange}
          options={HOUR_OPTIONS}
          minWidth={78}
          buttonClassName="!h-9 !py-0 !px-2.5 !text-xs !rounded-lg"
        />
        <CustomSelect
          value={minute}
          onChange={handleMinuteChange}
          options={MINUTE_OPTIONS}
          minWidth={78}
          buttonClassName="!h-9 !py-0 !px-2.5 !text-xs !rounded-lg"
        />
      </div>

      {/* Human-readable preview */}
      <div className="text-[0.7rem] text-dim">
        선택된 일시:{' '}
        <strong className={value ? 'text-primary-cyan' : 'text-muted'}>
          {value
            ? new Date(value).toLocaleString('ko-KR', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })
            : placeholder}
        </strong>
      </div>
    </div>
  );
};
