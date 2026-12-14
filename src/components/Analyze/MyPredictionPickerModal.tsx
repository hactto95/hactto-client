import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { getBallStyle } from '../../utils';
import {
  flattenFolderTree,
  getArchiveDefaultTitle,
  getDescendantFolderIds,
  getFolderColorStyle,
  getFolderPathLabel,
  type ArchiveFolder,
  type ArchiveItemSummary,
  type ArchiveItemType,
} from '../../types/archive';
import { ArchiveBadge } from '../Archive/ArchiveBadge';
import {
  ArchiveBoxIcon,
  CloseIcon,
  FolderIcon,
  SearchIcon,
} from '../Archive/ArchiveIcons';
import { CustomSelect } from '../CustomSelect';

export type PickedSourceTier = 'NORMAL' | 'PREMIUM' | 'ULTRA_PREMIUM';

interface MyPredictionPickerModalProps {
  isOpen: boolean;
  targetGameLabel: string;
  items: ArchiveItemSummary[];
  folders: ArchiveFolder[];
  loading: boolean;
  onClose: () => void;
  onSelect: (
    numbers: number[],
    label: string,
    sourceTier?: PickedSourceTier,
  ) => void;
}

export const MyPredictionPickerModal: React.FC<
  MyPredictionPickerModalProps
> = ({
  isOpen,
  targetGameLabel,
  items,
  folders,
  loading,
  onClose,
  onSelect,
}) => {
  const [typeFilter, setTypeFilter] = useState<'ALL' | ArchiveItemType>('ALL');
  const [folderFilter, setFolderFilter] = useState<number | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [folderTooltip, setFolderTooltip] = useState<{
    top: number;
    left: number;
    assigned: ArchiveFolder[];
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const flatFolders = useMemo(() => flattenFolderTree(folders), [folders]);

  const folderOptions = useMemo(
    () => [
      { value: 'ALL', label: '모든 폴더' },
      ...flatFolders.map(({ folder, pathLabel }) => ({
        value: String(folder.id),
        label: pathLabel,
        labelClassName: getFolderColorStyle(folder.color).textClass,
      })),
    ],
    [flatFolders],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const subtreeIds =
      folderFilter === 'ALL'
        ? null
        : getDescendantFolderIds(folders, folderFilter);
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.itemType !== typeFilter) return false;
      if (subtreeIds && !item.folderIds.some((fid) => subtreeIds.has(fid))) {
        return false;
      }
      if (q) {
        const title = (
          item.alias || getArchiveDefaultTitle(item)
        ).toLowerCase();
        const algoName = (item.algorithm?.name || '').toLowerCase();
        const ep = String(item.episode);
        const nums = item.numbers.join(',');
        if (
          !title.includes(q) &&
          !algoName.includes(q) &&
          !ep.includes(q) &&
          !nums.includes(q)
        ) {
          return false;
        }
      }
      return item.numbers.length >= 6;
    });
  }, [items, folders, typeFilter, folderFilter, query]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="admin-modal-overlay z-[1150]!"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-card admin-modal-content max-w-[600px]! w-full text-left! overflow-hidden">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-glass-border">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-purple/12 text-primary-purple border border-primary-purple/25">
              <ArchiveBoxIcon size={18} />
            </span>
            <div>
              <h3 className="m-0 text-base font-bold text-main">
                내 예측번호 불러오기
              </h3>
              <p className="m-0 text-xs text-muted">
                아카이브의 생성·분석 번호를 선택해{' '}
                <strong className="text-primary-cyan">{targetGameLabel}</strong>
                에 입력합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-dim hover:text-main hover:bg-surface-hover transition-colors cursor-pointer bg-transparent border-none"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Filters */}
        <div className="mt-4 mb-3 flex flex-col gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                { id: 'ALL', label: '전체' },
                { id: 'ALGORITHM', label: '예측 생성' },
                { id: 'PERSONAL', label: '예측 분석' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-primary-cyan/15 text-primary-cyan border-primary-cyan/40'
                    : 'bg-surface text-muted border-glass-border hover:bg-surface-hover'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {folders.length > 0 && (
              <CustomSelect
                value={String(folderFilter)}
                onChange={(val) =>
                  setFolderFilter(val === 'ALL' ? 'ALL' : Number(val))
                }
                options={folderOptions}
                align="right"
                minWidth={130}
                className="ml-auto"
                buttonClassName="py-1.5 text-xs!"
              />
            )}
          </div>

          <div className="relative">
            <SearchIcon
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dim pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="별칭, 회차, 알고리즘명 검색"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface border border-glass-border text-sm text-main placeholder:text-dim focus:outline-none focus:border-primary-cyan"
            />
          </div>
        </div>

        {/* List */}
        <div className="max-h-[50vh] overflow-y-auto flex flex-col gap-2 pr-1">
          {loading ? (
            <div className="py-12 text-center text-sm text-muted">
              내 예측번호를 불러오는 중...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-dim">
              불러올 수 있는 예측번호가 없습니다.
            </div>
          ) : (
            filtered.slice(0, 80).map((item) => {
              const title = item.alias || getArchiveDefaultTitle(item);
              const main6 = [...item.numbers.slice(0, 6)].sort((a, b) => a - b);
              const assignedFolders = item.folderIds
                .map((fid) => folders.find((x) => x.id === fid))
                .filter((f): f is ArchiveFolder => Boolean(f));
              const isUltraItem =
                Boolean(item.isUltraPremium) ||
                item.algorithm?.tier === 'ULTRA_PREMIUM' ||
                Boolean(item.algorithm?.type?.endsWith('_ULTRA_PREMIUM'));
              const isPremiumItem =
                !isUltraItem &&
                (item.algorithm?.tier === 'PREMIUM' || Boolean(item.isPremium));
              const sourceTier: PickedSourceTier = isUltraItem
                ? 'ULTRA_PREMIUM'
                : isPremiumItem
                  ? 'PREMIUM'
                  : 'NORMAL';

              return (
                <button
                  key={item.itemKey}
                  type="button"
                  onClick={() => {
                    setFolderTooltip(null);
                    onSelect(main6, title, sourceTier);
                    onClose();
                  }}
                  className={`w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface hover:bg-surface-hover border transition-all cursor-pointer text-left ${
                    isUltraItem
                      ? 'border-slate-300/60 hover:border-cyan-400/60'
                      : isPremiumItem
                        ? 'border-amber-400/35 hover:border-amber-400/70'
                        : 'border-glass-border hover:border-primary-cyan/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <span className="px-1.5 py-0.5 rounded-md bg-card border border-glass-border text-[0.65rem] font-extrabold text-muted tabular-nums whitespace-nowrap shrink-0">
                      {item.episode}회
                    </span>
                    <ArchiveBadge
                      itemType={item.itemType}
                      isPremium={item.isPremium}
                      isUltraPremium={isUltraItem}
                      compact
                    />
                    <span className="text-xs sm:text-sm font-bold text-main truncate">
                      {title}
                    </span>
                    {assignedFolders.length > 0 && (
                      <span
                        onMouseEnter={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setFolderTooltip({
                            top: rect.top - 8,
                            left: rect.left,
                            assigned: assignedFolders,
                          });
                        }}
                        onMouseLeave={() => setFolderTooltip(null)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan text-[0.65rem] font-extrabold tabular-nums shrink-0"
                      >
                        <FolderIcon size={10} className="shrink-0" />
                        <span>{assignedFolders.length}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {main6.map((n) => (
                      <span
                        key={n}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[0.72rem] font-extrabold tabular-nums"
                        style={getBallStyle(n)}
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {folderTooltip &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: `${folderTooltip.top}px`,
              left: `${folderTooltip.left}px`,
              transform: 'translateY(-100%)',
              zIndex: 1350,
              pointerEvents: 'none',
            }}
            className="min-w-[170px] max-w-[280px] rounded-xl bg-slate-900/95 dark:bg-slate-800/98 backdrop-blur-md border border-primary-cyan/35 shadow-xl p-2.5 flex flex-col gap-1.5"
          >
            <div className="text-[0.66rem] font-bold text-slate-400 uppercase tracking-wider">
              저장된 폴더 ({folderTooltip.assigned.length})
            </div>
            <div className="flex flex-col gap-1">
              {folderTooltip.assigned.map((f) => {
                const style = getFolderColorStyle(f.color);
                return (
                  <div
                    key={f.id}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${style.textClass}`}
                  >
                    <FolderIcon size={12} className="shrink-0" />
                    <span className="truncate">
                      {getFolderPathLabel(folders, f.id)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>,
    document.body,
  );
};
