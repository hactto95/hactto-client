import React, { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchArchive } from '../../services/archiveApi';
import {
  getArchiveDefaultTitle,
  type ArchiveItemSummary,
  type ArchiveItemType,
} from '../../types/archive';
import { getBallStyle } from '../../utils';
import { ArchiveBadge } from '../Archive/ArchiveBadge';
import {
  ArchiveBoxIcon,
  CheckIcon,
  CloseIcon,
  SearchIcon,
} from '../Archive/ArchiveIcons';

export interface ArchiveLinkPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedKeys: string[];
  maxCount?: number;
  onConfirm: (selectedItems: ArchiveItemSummary[]) => void;
}

const DEFAULT_MAX_COUNT = 5;

export const ArchiveLinkPickerModal: React.FC<ArchiveLinkPickerModalProps> = ({
  isOpen,
  onClose,
  selectedKeys,
  maxCount = DEFAULT_MAX_COUNT,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <ArchiveLinkPickerModalContent
      onClose={onClose}
      selectedKeys={selectedKeys}
      maxCount={maxCount}
      onConfirm={onConfirm}
    />
  );
};

const ArchiveLinkPickerModalContent: React.FC<
  Omit<ArchiveLinkPickerModalProps, 'isOpen'>
> = ({ onClose, selectedKeys, maxCount = DEFAULT_MAX_COUNT, onConfirm }) => {
  const titleId = useId();
  const [items, setItems] = useState<ArchiveItemSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ArchiveItemType>('ALL');
  const [draftKeys, setDraftKeys] = useState<string[]>(() =>
    selectedKeys.slice(0, maxCount),
  );

  useEffect(() => {
    let cancelled = false;

    fetchArchive()
      .then((res) => {
        if (!cancelled) {
          setItems(res.items ?? []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : '보관함 목록을 불러오지 못했습니다.';
          setError(message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const draftKeySet = useMemo(() => new Set(draftKeys), [draftKeys]);
  const isMaxReached = draftKeys.length >= maxCount;

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.itemType !== typeFilter) {
        return false;
      }
      if (item.numbers.length < 6) {
        return false;
      }
      if (!q) {
        return true;
      }
      const episodeStr = String(item.episode);
      const aliasStr = (item.alias ?? '').toLowerCase();
      const algoStr = (item.algorithm?.name ?? '').toLowerCase();
      const defaultTitle = getArchiveDefaultTitle(item).toLowerCase();
      const joinedNums = item.numbers.join(',');
      const matchesBall = item.numbers.some((n) => String(n) === q);

      return (
        episodeStr.includes(q) ||
        aliasStr.includes(q) ||
        algoStr.includes(q) ||
        defaultTitle.includes(q) ||
        joinedNums.includes(q) ||
        matchesBall
      );
    });
  }, [items, typeFilter, query]);

  const toggleItem = (itemKey: string) => {
    setDraftKeys((prev) => {
      if (prev.includes(itemKey)) {
        return prev.filter((k) => k !== itemKey);
      }
      if (prev.length >= maxCount) {
        return prev;
      }
      return [...prev, itemKey];
    });
  };

  const handleConfirm = () => {
    const byKey = new Map(items.map((item) => [item.itemKey, item]));
    const selectedItems = draftKeys
      .map((key) => byKey.get(key))
      .filter((item): item is ArchiveItemSummary => Boolean(item));
    onConfirm(selectedItems);
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[1150] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-card p-0! w-full sm:max-w-[600px] max-h-[85vh] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden text-left shadow-2xl border border-glass-border">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 border-b border-glass-border shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-cyan/12 text-primary-cyan border border-primary-cyan/25 shrink-0">
              <ArchiveBoxIcon size={18} />
            </span>
            <div className="min-w-0">
              <h3
                id={titleId}
                className="m-0 text-base font-bold text-main truncate"
              >
                보관함 번호 첨부
              </h3>
              <p className="m-0 text-xs text-muted">
                게시글에 공유할 보관함 번호를 최대 {maxCount}개까지 선택하세요.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-dim hover:text-main hover:bg-surface-hover transition-colors cursor-pointer bg-transparent border-none shrink-0"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Search & Filter Pills */}
        <div className="px-5 pt-4 pb-3 flex flex-col gap-3 border-b border-glass-border/60 shrink-0">
          <div className="relative">
            <SearchIcon
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dim pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="회차, 별칭, 알고리즘명, 번호 검색"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-surface border border-glass-border text-sm text-main placeholder:text-dim focus:outline-none focus:border-primary-cyan"
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'ALL', label: '전체' },
                  { id: 'ALGORITHM', label: '알고리즘' },
                  { id: 'PERSONAL', label: '개인분석' },
                ] as const
              ).map((tab) => {
                const active = typeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTypeFilter(tab.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-primary-cyan/15 text-primary-cyan border-primary-cyan/40'
                        : 'bg-surface text-muted border-glass-border hover:bg-surface-hover'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span
              className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-extrabold tabular-nums border whitespace-nowrap shrink-0 ${
                isMaxReached
                  ? 'bg-amber-500/15 text-amber-500 border-amber-500/35'
                  : 'bg-primary-cyan/12 text-primary-cyan border-primary-cyan/30'
              }`}
            >
              {draftKeys.length} / {maxCount} 선택됨
            </span>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-3 flex flex-col gap-2.5">
          {loading ? (
            <div className="py-12 text-center text-sm text-muted">
              보관함 목록을 불러오는 중...
            </div>
          ) : error ? (
            <div className="py-10 text-center flex flex-col items-center gap-2">
              <p className="m-0 text-sm text-rose-400 font-semibold">{error}</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-dim">
              조건에 맞는 보관함 번호가 없습니다.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isSelected = draftKeySet.has(item.itemKey);
              const isDisabled = !isSelected && isMaxReached;
              const title = item.alias || getArchiveDefaultTitle(item);
              const main6 = [...item.numbers.slice(0, 6)].sort((a, b) => a - b);

              return (
                <button
                  key={item.itemKey}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => toggleItem(item.itemKey)}
                  aria-pressed={isSelected}
                  className={`w-full shrink-0 min-h-[44px] flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'bg-primary-cyan/10 border-primary-cyan/50 shadow-sm cursor-pointer'
                      : isDisabled
                        ? 'bg-surface/40 border-glass-border/50 opacity-50 cursor-not-allowed'
                        : 'bg-surface hover:bg-surface-hover border-glass-border hover:border-primary-cyan/35 cursor-pointer'
                  }`}
                >
                  {/* Checkbox Indicator */}
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-primary-cyan border-primary-cyan text-slate-950'
                        : 'bg-card border-glass-border text-transparent'
                    }`}
                  >
                    <CheckIcon size={14} />
                  </span>

                  {/* Content */}
                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-card border border-glass-border text-[0.68rem] font-extrabold text-muted tabular-nums whitespace-nowrap shrink-0">
                        {item.episode}회
                      </span>
                      <ArchiveBadge
                        itemType={item.itemType}
                        isPremium={item.isPremium}
                        compact
                      />
                      <span className="text-xs sm:text-sm font-bold text-main truncate">
                        {title}
                      </span>
                    </div>

                    <div className="flex items-center flex-nowrap gap-1.5 overflow-x-auto">
                      {main6.map((n) => (
                        <span
                          key={n}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[0.72rem] font-extrabold tabular-nums shrink-0"
                          style={getBallStyle(n)}
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-glass-border bg-card/60 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold text-muted bg-surface hover:bg-surface-hover border border-glass-border transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-bold text-slate-950 bg-primary-cyan hover:opacity-90 border border-primary-cyan transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            선택 완료 ({draftKeys.length})
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
