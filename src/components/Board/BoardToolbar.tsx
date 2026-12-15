import React from 'react';
import { CustomSelect } from '../CustomSelect';
import type {
  BoardCategoryCounts,
  BoardCategoryFilter,
  BoardSort,
  BoardViewMode,
} from '../../types/board';

export interface BoardToolbarProps {
  category: BoardCategoryFilter;
  categoryCounts?: BoardCategoryCounts;
  aiOnly: boolean;
  sort: BoardSort;
  viewMode: BoardViewMode;
  searchQuery: string;
  searchTarget: string;
  activeSearchQuery: string;
  rankFilter: string;
  roundFilter: string;
  myPostsOnly: boolean;
  isAuthenticated: boolean;
  isWritingOrDetail: boolean;
  filteredCount: number;
  selectedPostIds: number[];
  onSelectCategory: (cat: BoardCategoryFilter) => void;
  onToggleAiOnly: () => void;
  onChangeSort: (sort: BoardSort) => void;
  onChangeViewMode: (mode: BoardViewMode) => void;
  onChangeSearchQuery: (q: string) => void;
  onChangeSearchTarget: (t: string) => void;
  onSubmitSearch: () => void;
  onChangeRankFilter: (r: string) => void;
  onChangeRoundFilter: (rd: string) => void;
  onResetFilters: () => void;
  onToggleMyPostsOnly: () => void;
  onToggleSelectAll: (checked: boolean) => void;
  onBulkDelete: () => void;
  onStartWrite: () => void;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

const CATEGORY_TABS: { key: BoardCategoryFilter; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'FREE', label: '자유' },
  { key: 'KNOWHOW', label: '노하우' },
  { key: 'WINNING', label: '당첨 인증' },
];

export const BoardToolbar: React.FC<BoardToolbarProps> = ({
  category,
  categoryCounts,
  aiOnly,
  sort,
  viewMode,
  searchQuery,
  searchTarget,
  activeSearchQuery,
  rankFilter,
  roundFilter,
  myPostsOnly,
  isAuthenticated,
  isWritingOrDetail,
  filteredCount,
  selectedPostIds,
  onSelectCategory,
  onToggleAiOnly,
  onChangeSort,
  onChangeViewMode,
  onChangeSearchQuery,
  onChangeSearchTarget,
  onSubmitSearch,
  onChangeRankFilter,
  onChangeRoundFilter,
  onResetFilters,
  onToggleMyPostsOnly,
  onToggleSelectAll,
  onBulkDelete,
  onStartWrite,
  sidebarOpen = true,
  onToggleSidebar,
}) => {
  const hasActiveFilter = Boolean(
    roundFilter || rankFilter || activeSearchQuery || aiOnly,
  );
  const allSelected =
    filteredCount > 0 && selectedPostIds.length === filteredCount;

  return (
    <header className="flex flex-col gap-3">
      {/* Row 1: Editorial Header + Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="m-0 font-display text-2xl sm:text-[1.65rem] font-extrabold tracking-tight text-main whitespace-nowrap">
            커뮤니티
          </h1>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-glass-border bg-surface/60 px-2.5 py-0.5 text-[11px] font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-cyan" />
            AI 정량 브리핑 · 노하우 · 당첨 인증
          </span>
        </div>

        {!isWritingOrDetail && (
          <div className="flex items-center gap-2 shrink-0">
            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-pressed={sidebarOpen}
                title={sidebarOpen ? '오른쪽 패널 접기' : '오른쪽 패널 펼치기'}
                className={`hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer transition-all border whitespace-nowrap ${
                  sidebarOpen
                    ? 'bg-transparent border-glass-border text-muted hover:text-main hover:bg-surface/60'
                    : 'bg-primary-cyan/12 border-primary-cyan/50 text-primary-cyan hover:bg-primary-cyan/20'
                }`}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <line x1="15" y1="3" x2="15" y2="21" />
                </svg>
                {sidebarOpen ? '패널 접기' : '패널 펼치기'}
              </button>
            )}
            {isAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={onToggleMyPostsOnly}
                  className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer transition-all border whitespace-nowrap ${
                    myPostsOnly
                      ? 'bg-primary-cyan/12 border-primary-cyan/60 text-primary-cyan'
                      : 'bg-transparent border-glass-border text-muted hover:text-main hover:bg-surface/60'
                  }`}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  내 글
                </button>
                <button
                  type="button"
                  onClick={onStartWrite}
                  className="btn-submit inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                  새 글 작성
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Row 2: Clean Borderless Underline Tab Bar + Integrated Search/Sort */}
      <div className="flex flex-col gap-2.5 border-b border-glass-border pb-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Tabs (Linear/Toss style — zero boxes-in-boxes) */}
          <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
            <div
              role="tablist"
              aria-label="게시판 카테고리"
              className="flex items-center gap-1"
            >
              {CATEGORY_TABS.map((tab) => {
                const isActive = category === tab.key;
                const count = categoryCounts?.[tab.key];
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectCategory(tab.key)}
                    className={`relative inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-[13px] font-bold cursor-pointer border-none transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-primary-cyan/15 text-primary-cyan'
                        : 'bg-transparent text-muted hover:text-main hover:bg-surface/60'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof count === 'number' && (
                      <span
                        className={`text-[11px] font-bold tabular-nums ${
                          isActive ? 'text-primary-cyan/90' : 'text-dim'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-[-11px] left-2 right-2 h-[2px] rounded-full bg-primary-cyan"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {!isWritingOrDetail && (
              <>
                <span className="mx-1 h-4 w-px bg-glass-border hidden sm:inline-block" />
                <button
                  type="button"
                  onClick={onToggleAiOnly}
                  aria-pressed={aiOnly}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-bold cursor-pointer border transition-all whitespace-nowrap ${
                    aiOnly
                      ? 'border-primary-purple/60 bg-primary-purple/15 text-primary-purple shadow-xs'
                      : 'border-glass-border/80 bg-transparent text-muted hover:text-main hover:border-primary-purple/40'
                  }`}
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                  </svg>
                  AI 분석만
                </button>
              </>
            )}
          </div>

          {/* Right Controls: Sort + View Mode + Unified Search Pill */}
          {!isWritingOrDetail && (
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto lg:justify-end">
              <CustomSelect
                value={sort}
                onChange={(val) => onChangeSort(val as BoardSort)}
                className="shrink-0"
                minWidth={86}
                buttonClassName="h-9 px-2.5 text-xs rounded-xl font-semibold bg-surface/60"
                options={[
                  { value: 'latest', label: '최신순' },
                  { value: 'likes', label: '좋아요순' },
                  { value: 'views', label: '조회순' },
                ]}
              />

              {category === 'WINNING' && (
                <div
                  role="group"
                  aria-label="당첨 인증 보기 방식"
                  className="inline-flex items-center rounded-xl border border-glass-border bg-surface/60 p-0.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => onChangeViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    title="리스트 보기"
                    className={`inline-flex items-center justify-center h-7 w-7 rounded-lg border-none cursor-pointer transition-colors ${
                      viewMode === 'list'
                        ? 'bg-primary-cyan text-white'
                        : 'bg-transparent text-muted hover:text-main'
                    }`}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="8" y1="6" x2="21" y2="6" />
                      <line x1="8" y1="12" x2="21" y2="12" />
                      <line x1="8" y1="18" x2="21" y2="18" />
                      <line x1="3" y1="6" x2="3.01" y2="6" />
                      <line x1="3" y1="12" x2="3.01" y2="12" />
                      <line x1="3" y1="18" x2="3.01" y2="18" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeViewMode('gallery')}
                    aria-pressed={viewMode === 'gallery'}
                    title="갤러리 보기"
                    className={`inline-flex items-center justify-center h-7 w-7 rounded-lg border-none cursor-pointer transition-colors ${
                      viewMode === 'gallery'
                        ? 'bg-primary-cyan text-white'
                        : 'bg-transparent text-muted hover:text-main'
                    }`}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="3" width="7" height="7" rx="1" />
                      <rect x="14" y="3" width="7" height="7" rx="1" />
                      <rect x="14" y="14" width="7" height="7" rx="1" />
                      <rect x="3" y="14" width="7" height="7" rx="1" />
                    </svg>
                  </button>
                </div>
              )}

              {/* Unified Search Control */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSubmitSearch();
                }}
                className="flex items-center flex-1 sm:flex-initial sm:w-[270px] h-9 rounded-xl border border-glass-border bg-surface/60 focus-within:border-primary-cyan/60 focus-within:bg-card transition-colors overflow-hidden"
              >
                <select
                  aria-label="검색 대상"
                  value={searchTarget}
                  onChange={(e) => onChangeSearchTarget(e.target.value)}
                  className="h-full bg-transparent border-none pl-2.5 pr-1 text-xs font-semibold text-muted focus:outline-none cursor-pointer shrink-0"
                >
                  <option value="all" className="bg-card text-main">
                    전체
                  </option>
                  <option value="title" className="bg-card text-main">
                    제목
                  </option>
                  <option value="content" className="bg-card text-main">
                    내용
                  </option>
                  <option value="author" className="bg-card text-main">
                    작성자
                  </option>
                </select>
                <span className="h-3.5 w-px bg-glass-border shrink-0" />
                <input
                  type="text"
                  placeholder="제목, 내용, 작성자 검색"
                  value={searchQuery}
                  onChange={(e) => onChangeSearchQuery(e.target.value)}
                  className="flex-1 min-w-0 h-full bg-transparent border-none px-2.5 text-xs text-main placeholder:text-dim focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="검색"
                  className="inline-flex h-full px-2.5 items-center justify-center border-none bg-transparent text-muted hover:text-primary-cyan cursor-pointer transition-colors shrink-0"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Conditional Sub-Row: WINNING filters / Bulk actions / Filter Reset */}
        {!isWritingOrDetail &&
          (category === 'WINNING' || myPostsOnly || hasActiveFilter) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {category === 'WINNING' && (
                  <>
                    <CustomSelect
                      value={rankFilter}
                      onChange={onChangeRankFilter}
                      className="shrink-0"
                      minWidth={96}
                      buttonClassName="h-8 px-2.5 text-xs rounded-xl font-medium"
                      options={[
                        { value: '', label: '등수 전체' },
                        { value: '1', label: '1등' },
                        { value: '2', label: '2등' },
                        { value: '3', label: '3등' },
                        { value: '4', label: '4등' },
                        { value: '5', label: '5등' },
                      ]}
                    />
                    <input
                      type="number"
                      placeholder="회차 (예: 1254)"
                      value={roundFilter}
                      onChange={(e) => onChangeRoundFilter(e.target.value)}
                      className="input-glow no-spin w-28 h-8 py-1 px-2.5 text-xs rounded-xl bg-surface/60 border border-glass-border text-main placeholder:text-dim"
                    />
                  </>
                )}

                {myPostsOnly && (
                  <>
                    <label
                      className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-xs font-semibold cursor-pointer select-none border ${
                        allSelected
                          ? 'bg-primary-cyan/15 border-primary-cyan text-main'
                          : 'bg-surface border-glass-border text-muted'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={(e) => onToggleSelectAll(e.target.checked)}
                        className="accent-primary-cyan cursor-pointer"
                      />
                      전체 선택
                    </label>
                    <button
                      type="button"
                      onClick={onBulkDelete}
                      disabled={selectedPostIds.length === 0}
                      className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                        selectedPostIds.length > 0
                          ? 'bg-error/15 border-error/50 text-error cursor-pointer'
                          : 'bg-surface border-glass-border text-muted cursor-not-allowed opacity-50'
                      }`}
                    >
                      선택 삭제 ({selectedPostIds.length})
                    </button>
                  </>
                )}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-primary-cyan bg-transparent border-none cursor-pointer px-1.5 py-1"
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                  필터 초기화
                </button>
              )}
            </div>
          )}
      </div>
    </header>
  );
};
