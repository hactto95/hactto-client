import React from 'react';

export interface BoardPaginationProps {
  page: number;
  limit: number;
  total: number;
  onChangePage: (nextPage: number) => void;
}

export const BoardPagination: React.FC<BoardPaginationProps> = ({
  page,
  limit,
  total,
  onChangePage,
}) => {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const windowSize = 5;
  const half = Math.floor(windowSize / 2);
  let start = Math.max(1, safePage - half);
  const end = Math.min(totalPages, start + windowSize - 1);
  if (end - start + 1 < windowSize) {
    start = Math.max(1, end - windowSize + 1);
  }

  const pages: number[] = [];
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  const startItem = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const endItem = Math.min(total, safePage * limit);

  return (
    <nav
      aria-label="게시글 페이지네이션"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-glass-border/70 bg-card/70 px-3.5 py-2.5"
    >
      {/* Left: Range & Total */}
      <div className="text-[11.5px] text-dim tabular-nums">
        총 <strong className="text-main">{total.toLocaleString()}</strong>개 중{' '}
        <span className="text-muted">
          {startItem}-{endItem}
        </span>
      </div>

      {/* Center: Page Buttons */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onChangePage(1)}
          aria-label="첫 페이지"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-glass-border bg-surface/70 text-[11px] font-semibold text-muted hover:text-main hover:border-primary-cyan/40 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          «
        </button>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onChangePage(safePage - 1)}
          className="inline-flex h-7 px-2 items-center justify-center rounded-lg border border-glass-border bg-surface/70 text-[11px] font-semibold text-muted hover:text-main hover:border-primary-cyan/40 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          이전
        </button>

        {pages.map((p) => {
          const isCurrent = p === safePage;
          return (
            <button
              key={p}
              type="button"
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onChangePage(p)}
              className={`inline-flex h-7 min-w-[28px] px-2 items-center justify-center rounded-lg text-xs font-bold tabular-nums border cursor-pointer transition-colors ${
                isCurrent
                  ? 'border-primary-cyan bg-primary-cyan text-white shadow-xs'
                  : 'border-glass-border bg-surface/70 text-muted hover:text-main hover:border-primary-cyan/40'
              }`}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onChangePage(safePage + 1)}
          className="inline-flex h-7 px-2 items-center justify-center rounded-lg border border-glass-border bg-surface/70 text-[11px] font-semibold text-muted hover:text-main hover:border-primary-cyan/40 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          다음
        </button>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onChangePage(totalPages)}
          aria-label="마지막 페이지"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-glass-border bg-surface/70 text-[11px] font-semibold text-muted hover:text-main hover:border-primary-cyan/40 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          »
        </button>
      </div>

      {/* Right: Page Counter */}
      <span className="text-[11px] font-medium text-dim tabular-nums">
        {safePage} / {totalPages} 페이지
      </span>
    </nav>
  );
};
