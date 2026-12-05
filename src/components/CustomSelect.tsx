import React, { useEffect, useRef, useState } from 'react';

export interface CustomSelectOption {
  value: string;
  label: string;
  labelClassName?: string;
}

export interface CustomSelectGroup {
  label: string;
  options: CustomSelectOption[];
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options?: CustomSelectOption[];
  groups?: CustomSelectGroup[];
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  align?: 'left' | 'right';
  minWidth?: number | string;
}

/**
 * OS 네이티브 <select> 팝오버 깨짐 현상을 원천 방지하는 글래스모피즘 커스텀 드롭다운
 * - 단일 옵션(options) 및 그룹 옵션(groups) 모두 지원
 * - 외부 클릭 및 ESC 키 닫기 지원
 * - 라이트/다크 테마 토큰(--bg-card, --text-main, --primary-cyan) 완벽 대응
 */
export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options = [],
  groups,
  className = '',
  buttonClassName = '',
  menuClassName = '',
  align = 'left',
  minWidth,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const flatOptions: CustomSelectOption[] = groups
    ? groups.flatMap((g) => g.options)
    : options;

  const currentOption =
    flatOptions.find((o) => String(o.value) === String(value)) ||
    flatOptions[0];

  const renderOptionButton = (opt: CustomSelectOption) => {
    const isSelected = String(opt.value) === String(value);
    return (
      <button
        key={opt.value}
        type="button"
        onClick={() => {
          onChange(opt.value);
          setOpen(false);
        }}
        className={`w-full px-3 py-2 rounded-lg text-xs sm:text-[0.82rem] text-left flex items-center justify-between gap-2.5 cursor-pointer border-none transition-colors ${
          isSelected
            ? `bg-primary-cyan/15 font-bold ${opt.labelClassName || 'text-primary-cyan'}`
            : `bg-transparent font-medium hover:bg-surface-hover ${opt.labelClassName || 'text-main'}`
        }`}
      >
        <span className="truncate">{opt.label}</span>
        {isSelected && (
          <svg
            className="w-3.5 h-3.5 text-primary-cyan shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </button>
    );
  };

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center select-none ${className}`}
      style={minWidth ? { minWidth } : undefined}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover border text-xs sm:text-[0.84rem] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-all outline-none ${
          open
            ? 'border-primary-cyan text-primary-cyan shadow-[0_0_0_3px_var(--primary-cyan-glow)]'
            : 'border-glass-border hover:border-glass-border-strong text-main'
        } ${buttonClassName}`}
      >
        <span className={`truncate ${currentOption?.labelClassName || ''}`}>
          {currentOption?.label ?? ''}
        </span>
        <svg
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-primary-cyan' : 'text-dim'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-[calc(100%+6px)] z-[1200] min-w-full w-max max-w-[300px] max-h-[260px] overflow-y-auto rounded-xl bg-card/98 backdrop-blur-xl border border-glass-border-strong shadow-[0_14px_34px_rgba(0,0,0,0.45)] p-1.5 flex flex-col gap-0.5 ${menuClassName}`}
        >
          {groups
            ? groups.map((group, gIdx) => (
                <div key={group.label} className="flex flex-col gap-0.5">
                  {gIdx > 0 && (
                    <div className="my-1 border-t border-glass-border" />
                  )}
                  <div className="px-2.5 py-1 text-[0.7rem] font-bold text-dim uppercase tracking-wider">
                    {group.label}
                  </div>
                  {group.options.map((opt) => renderOptionButton(opt))}
                </div>
              ))
            : options.map((opt) => renderOptionButton(opt))}
        </div>
      )}
    </div>
  );
};
