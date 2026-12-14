import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getBallStyle } from '../../utils';
import {
  getArchiveDefaultTitle,
  getFolderColorStyle,
  getFolderPathLabel,
  isArchiveItemUltraPremium,
  type ArchiveFolder,
  type ArchiveItemSummary,
} from '../../types/archive';
import { ArchiveBadge } from './ArchiveBadge';
import {
  ChartBarIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  FolderIcon,
  GripVerticalIcon,
  LinkIcon,
  PencilIcon,
  SparklesIcon,
  ScanChartIcon,
  TrashIcon,
} from './ArchiveIcons';

interface ArchiveListItemProps {
  item: ArchiveItemSummary;
  folders: ArchiveFolder[];
  isSelected: boolean;
  isHighlighted?: boolean;
  linkedItems?: ArchiveItemSummary[];
  onJumpToLinked?: (target: ArchiveItemSummary) => void;
  onToggleSelect: (itemKey: string) => void;
  onCopy: (item: ArchiveItemSummary) => void;
  onOpenFolderAssign: (item: ArchiveItemSummary) => void;
  onOpenDetail: (item: ArchiveItemSummary) => void;
  onSaveAlias: (
    item: ArchiveItemSummary,
    alias: string | null,
  ) => Promise<void>;
  onDeletePersonal?: (item: ArchiveItemSummary) => void;
  onDragStartItem: (e: React.DragEvent, item: ArchiveItemSummary) => void;
  onDragOverItem?: (
    e: React.DragEvent,
    item: ArchiveItemSummary,
    position: 'above' | 'below',
  ) => void;
  onDragLeaveItem?: (item: ArchiveItemSummary) => void;
  onDropOnItem?: (
    e: React.DragEvent,
    targetItem: ArchiveItemSummary,
    position: 'above' | 'below',
  ) => void;
  onDragEndItem?: () => void;
  dropIndicator?: 'above' | 'below' | null;
}

export const ArchiveListItem: React.FC<ArchiveListItemProps> = ({
  item,
  folders,
  isSelected,
  isHighlighted = false,
  linkedItems = [],
  onJumpToLinked,
  onToggleSelect,
  onCopy,
  onOpenFolderAssign,
  onOpenDetail,
  onSaveAlias,
  onDeletePersonal,
  onDragStartItem,
  onDragOverItem,
  onDragLeaveItem,
  onDropOnItem,
  onDragEndItem,
  dropIndicator = null,
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditingAlias, setIsEditingAlias] = useState(false);
  const [aliasDraft, setAliasDraft] = useState(item.alias ?? '');
  const [savingAlias, setSavingAlias] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const folderBtnRef = useRef<HTMLButtonElement | null>(null);
  const [folderTooltipPos, setFolderTooltipPos] = useState<{
    top: number;
    right: number;
  } | null>(null);
  const linkBtnRef = useRef<HTMLButtonElement | null>(null);
  const linkMenuRef = useRef<HTMLDivElement | null>(null);
  const [linkTooltipPos, setLinkTooltipPos] = useState<{
    top: number;
    right: number;
  } | null>(null);
  const [linkMenuPos, setLinkMenuPos] = useState<{
    top: number;
    right: number;
  } | null>(null);

  useEffect(() => {
    if (!linkMenuPos) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        linkMenuRef.current &&
        !linkMenuRef.current.contains(e.target as Node) &&
        linkBtnRef.current &&
        !linkBtnRef.current.contains(e.target as Node)
      ) {
        setLinkMenuPos(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLinkMenuPos(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [linkMenuPos]);

  const displayTitle = item.alias || getArchiveDefaultTitle(item);
  const isDrawn = item.matchResult !== null;
  const matchedSet = new Set(item.matchResult?.matchedNumbers ?? []);
  const bonusNumber =
    item.matchResult && item.matchResult.winningNumbers.length >= 7
      ? item.matchResult.winningNumbers[6]
      : null;

  const getArchiveBallPresentation = (
    n: number,
  ): { className: string; style: React.CSSProperties; title?: string } => {
    if (!isDrawn) {
      return {
        className: '',
        style: getBallStyle(n),
      };
    }
    if (matchedSet.has(n)) {
      return {
        className: 'ring-2 ring-amber-400 scale-105 shadow-md',
        style: getBallStyle(n),
        title: '일치 번호',
      };
    }
    if (bonusNumber !== null && n === bonusNumber) {
      return {
        className: 'ring-2 ring-purple-400 scale-105 shadow-md',
        style: getBallStyle(n),
        title: '보너스 일치',
      };
    }
    return {
      className: 'opacity-70',
      style: {
        background: 'transparent',
        border: '1.5px dashed var(--border-glass-strong)',
        color: 'var(--text-dim)',
        boxShadow: 'none',
        textShadow: 'none',
      },
      title: '미일치 번호',
    };
  };
  const assignedFolders = item.folderIds
    .map((fid) => folders.find((f) => f.id === fid))
    .filter((f): f is ArchiveFolder => Boolean(f));

  const handleFolderBtnEnter = () => {
    if (assignedFolders.length === 0) return;
    const rect = folderBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    setFolderTooltipPos({
      top: rect.top - 8,
      right: window.innerWidth - rect.right,
    });
  };

  const handleCopyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy(item);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleAliasSubmit = async () => {
    if (savingAlias) return;
    setSavingAlias(true);
    try {
      await onSaveAlias(item, aliasDraft.trim() || null);
      setIsEditingAlias(false);
    } finally {
      setSavingAlias(false);
    }
  };

  const renderRankBadge = () => {
    if (!item.matchResult) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[0.66rem] font-semibold bg-surface border border-glass-border text-dim whitespace-nowrap">
          추첨 대기
        </span>
      );
    }
    if (item.matchResult.rank >= 1 && item.matchResult.rank <= 5) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[0.66rem] font-extrabold bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-400 whitespace-nowrap">
          {item.matchResult.rank}등 당첨
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[0.66rem] font-semibold bg-surface border border-glass-border text-muted whitespace-nowrap">
        미당첨
      </span>
    );
  };

  const main6 = [...item.numbers.slice(0, 6)].sort((a, b) => a - b);

  return (
    <div
      id={`archive-item-${item.itemKey}`}
      draggable={!isEditingAlias}
      onDragStart={(e) => {
        if (isEditingAlias) {
          e.preventDefault();
          return;
        }
        onDragStartItem(e, item);
      }}
      onDragOver={(e) => {
        if (!onDragOverItem) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const pos = e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
        onDragOverItem(e, item, pos);
      }}
      onDragLeave={() => onDragLeaveItem?.(item)}
      onDrop={(e) => {
        if (!onDropOnItem) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const pos = e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
        onDropOnItem(e, item, pos);
      }}
      onDragEnd={() => onDragEndItem?.()}
      className={`group rounded-2xl border transition-all duration-200 ${
        dropIndicator === 'above'
          ? 'border-t-2 border-t-primary-cyan shadow-[0_-3px_12px_var(--primary-cyan-glow)]'
          : dropIndicator === 'below'
            ? 'border-b-2 border-b-primary-cyan shadow-[0_3px_12px_var(--primary-cyan-glow)]'
            : ''
      } ${
        isHighlighted
          ? 'bg-primary-cyan/15 border-primary-cyan ring-2 ring-primary-cyan/50 shadow-[0_0_20px_var(--primary-cyan-glow)]'
          : isSelected
            ? 'bg-primary-cyan/8 border-primary-cyan/45'
            : 'bg-card border-glass-border hover:border-primary-cyan/35 hover:bg-surface/60'
      }`}
    >
      {/* Main Row */}
      <div
        onClick={() => {
          if (!isEditingAlias) {
            setMobileExpanded((prev) => !prev);
          }
        }}
        className="flex items-center gap-2.5 px-3 py-2.5 cursor-pointer lg:cursor-default"
      >
        {/* Drag Handle (Desktop) */}
        <div
          className="hidden lg:flex items-center text-dim/60 group-hover:text-dim cursor-grab active:cursor-grabbing shrink-0"
          title="드래그해 순서 변경 또는 좌측 폴더로 담기"
        >
          <GripVerticalIcon size={14} />
        </div>

        {/* Multi-select Checkbox */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(item.itemKey);
          }}
          aria-label="항목 선택"
          className={`inline-flex h-4 w-4 items-center justify-center rounded border shrink-0 transition-colors cursor-pointer ${
            isSelected
              ? 'bg-primary-cyan border-primary-cyan text-white'
              : 'bg-transparent border-glass-border hover:border-primary-cyan/60 text-transparent'
          }`}
        >
          <CheckIcon size={11} />
        </button>

        {/* Left/Center Content Area: Hover Crossfade to Numbers on Desktop */}
        <div className="relative flex-1 min-w-0 min-h-[34px] flex items-center">
          {isEditingAlias ? (
            <div
              className="flex items-center gap-1.5 w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="text"
                maxLength={40}
                value={aliasDraft}
                onChange={(e) => setAliasDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAliasSubmit();
                  if (e.key === 'Escape') {
                    setAliasDraft(item.alias ?? '');
                    setIsEditingAlias(false);
                  }
                }}
                placeholder={getArchiveDefaultTitle(item)}
                className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-surface border border-primary-cyan text-xs sm:text-sm text-main focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={handleAliasSubmit}
                disabled={savingAlias}
                className="px-2.5 py-1 rounded-lg bg-primary-cyan text-white text-xs font-bold border-none cursor-pointer shrink-0"
              >
                저장
              </button>
              <button
                type="button"
                onClick={() => {
                  setAliasDraft(item.alias ?? '');
                  setIsEditingAlias(false);
                }}
                className="px-2 py-1 rounded-lg bg-surface text-muted text-xs border border-glass-border cursor-pointer shrink-0"
              >
                취소
              </button>
            </div>
          ) : (
            <>
              {/* Default View: Episode Badge + Type Badges + ALIAS/Default Title */}
              <div className="flex items-center gap-1.5 min-w-0 w-full transition-opacity duration-150 lg:group-hover:opacity-0 lg:group-hover:pointer-events-none">
                <span className="px-1.5 py-0.5 rounded-md bg-surface border border-glass-border text-[0.65rem] font-extrabold text-muted tabular-nums whitespace-nowrap shrink-0">
                  {item.episode}회
                </span>
                <ArchiveBadge
                  itemType={item.itemType}
                  isPremium={item.isPremium}
                  isUltraPremium={isArchiveItemUltraPremium(item)}
                  isScanned={item.isScanned}
                  compact
                />
                <span className="text-xs sm:text-sm font-bold text-main truncate">
                  {displayTitle}
                </span>
              </div>

              {/* Desktop Hover View: Numbers ONLY (clean 6 balls) */}
              <div className="hidden lg:flex items-center gap-1.5 absolute inset-0 opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150">
                {main6.map((n) => {
                  const {
                    className: matchClass,
                    style: ballStyle,
                    title,
                  } = getArchiveBallPresentation(n);
                  return (
                    <span
                      key={n}
                      title={title}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[0.74rem] font-extrabold tabular-nums shadow-xs ${matchClass}`}
                      style={ballStyle}
                    >
                      {n}
                    </span>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Right Fixed Action Bar (never hidden on hover) */}
        <div
          className="flex items-center gap-1 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {linkedItems.length > 0 && onJumpToLinked && (
            <>
              <button
                ref={linkBtnRef}
                type="button"
                onMouseEnter={() => {
                  if (linkMenuPos) return;
                  const rect = linkBtnRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  setLinkTooltipPos({
                    top: rect.top - 8,
                    right: window.innerWidth - rect.right,
                  });
                }}
                onMouseLeave={() => setLinkTooltipPos(null)}
                onClick={() => {
                  setLinkTooltipPos(null);
                  if (linkedItems.length === 1) {
                    onJumpToLinked(linkedItems[0]);
                    return;
                  }
                  if (linkMenuPos) {
                    setLinkMenuPos(null);
                    return;
                  }
                  const rect = linkBtnRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  setLinkMenuPos({
                    top: rect.bottom + 6,
                    right: window.innerWidth - rect.right,
                  });
                }}
                className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[0.65rem] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  linkedItems[0].itemType === 'ALGORITHM'
                    ? 'bg-primary-cyan/10 border-primary-cyan/35 text-primary-cyan hover:bg-primary-cyan/20'
                    : 'bg-primary-purple/10 border-primary-purple/35 text-primary-purple hover:bg-primary-purple/20'
                }`}
              >
                <LinkIcon size={11} />
                <span>
                  {linkedItems[0].itemType === 'ALGORITHM' ? '원본' : '연결'}
                  {linkedItems.length > 1 ? ` ${linkedItems.length}` : ''}
                </span>
              </button>

              {/* Hover Preview Tooltip */}
              {linkTooltipPos &&
                !linkMenuPos &&
                createPortal(
                  <div
                    style={{
                      position: 'fixed',
                      top: `${linkTooltipPos.top}px`,
                      right: `${linkTooltipPos.right}px`,
                      transform: 'translateY(-100%)',
                      zIndex: 1320,
                      pointerEvents: 'none',
                    }}
                    className="min-w-[200px] max-w-[300px] rounded-xl bg-slate-900/95 dark:bg-slate-800/98 backdrop-blur-md border border-primary-cyan/40 shadow-xl p-2.5 flex flex-col gap-1.5"
                  >
                    <div className="text-[0.65rem] font-bold text-slate-400">
                      {linkedItems[0].itemType === 'ALGORITHM'
                        ? `연결된 원본 생성 (${linkedItems.length})`
                        : `연결된 예측 분석 (${linkedItems.length})`}
                    </div>
                    <div className="flex flex-col gap-1">
                      {linkedItems.slice(0, 6).map((li) => (
                        <div
                          key={li.itemKey}
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            li.itemType === 'ALGORITHM'
                              ? 'text-cyan-400'
                              : 'text-purple-400'
                          }`}
                        >
                          {li.itemType === 'ALGORITHM' ? (
                            <SparklesIcon size={12} className="shrink-0" />
                          ) : (
                            <ScanChartIcon size={12} className="shrink-0" />
                          )}
                          <span className="truncate">
                            {li.episode}회 ·{' '}
                            {li.alias || getArchiveDefaultTitle(li)}
                          </span>
                        </div>
                      ))}
                      {linkedItems.length > 6 && (
                        <span className="text-[0.65rem] text-slate-400">
                          +{linkedItems.length - 6}개 더 있음 (클릭하여 선택)
                        </span>
                      )}
                    </div>
                  </div>,
                  document.body,
                )}

              {/* Clickable Multi-Link Popover (when >= 2 linked items) */}
              {linkMenuPos &&
                linkedItems.length > 1 &&
                createPortal(
                  <div
                    ref={linkMenuRef}
                    style={{
                      position: 'fixed',
                      top: `${linkMenuPos.top}px`,
                      right: `${linkMenuPos.right}px`,
                      zIndex: 1330,
                    }}
                    className="min-w-[220px] max-w-[310px] max-h-[260px] overflow-y-auto rounded-xl bg-card/98 backdrop-blur-xl border border-glass-border-strong shadow-[0_14px_34px_rgba(0,0,0,0.45)] p-1.5 flex flex-col gap-1"
                  >
                    <div className="px-2 py-1 text-[0.66rem] font-bold text-dim border-b border-glass-border">
                      {linkedItems[0].itemType === 'ALGORITHM'
                        ? `이동할 원본 생성 선택 (${linkedItems.length})`
                        : `이동할 연결 분석 선택 (${linkedItems.length})`}
                    </div>
                    {linkedItems.map((li) => (
                      <button
                        key={li.itemKey}
                        type="button"
                        onClick={() => {
                          setLinkMenuPos(null);
                          onJumpToLinked(li);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-transparent hover:bg-surface-hover border-none text-left flex items-center gap-1.5 text-xs font-semibold text-main cursor-pointer transition-colors"
                      >
                        {li.itemType === 'ALGORITHM' ? (
                          <SparklesIcon
                            size={12}
                            className="text-primary-cyan shrink-0"
                          />
                        ) : (
                          <ScanChartIcon
                            size={12}
                            className="text-primary-purple shrink-0"
                          />
                        )}
                        <span className="px-1 py-0.5 rounded bg-surface border border-glass-border text-[0.62rem] font-bold text-muted tabular-nums shrink-0">
                          {li.episode}회
                        </span>
                        <span className="truncate">
                          {li.alias || getArchiveDefaultTitle(li)}
                        </span>
                      </button>
                    ))}
                  </div>,
                  document.body,
                )}
            </>
          )}

          <div className="hidden sm:block mr-1">{renderRankBadge()}</div>

          {!isEditingAlias && (
            <button
              type="button"
              onClick={() => {
                setAliasDraft(item.alias ?? '');
                setIsEditingAlias(true);
              }}
              title="별칭(ALIAS) 편집"
              className="hidden lg:inline-flex p-1.5 rounded-lg text-dim hover:text-main hover:bg-surface-hover bg-transparent border-none cursor-pointer transition-colors"
            >
              <PencilIcon size={14} />
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyClick}
            title="예측번호 복사"
            className={`inline-flex p-1.5 rounded-lg bg-transparent border-none cursor-pointer transition-colors ${
              copied
                ? 'text-success bg-success/10'
                : 'text-dim hover:text-primary-cyan hover:bg-surface-hover'
            }`}
          >
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
          </button>

          <button
            ref={folderBtnRef}
            type="button"
            onMouseEnter={handleFolderBtnEnter}
            onMouseLeave={() => setFolderTooltipPos(null)}
            onClick={() => {
              setFolderTooltipPos(null);
              onOpenFolderAssign(item);
            }}
            title={assignedFolders.length === 0 ? '폴더에 담기' : undefined}
            className={`hidden lg:inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border cursor-pointer transition-colors ${
              assignedFolders.length > 0
                ? 'bg-primary-cyan/10 border-primary-cyan/30 text-primary-cyan hover:bg-primary-cyan/20'
                : 'bg-transparent border-transparent text-dim hover:text-primary-cyan hover:bg-surface-hover'
            }`}
          >
            <FolderIcon size={14} />
            {assignedFolders.length > 0 && (
              <span className="text-[0.68rem] font-extrabold tabular-nums leading-none">
                {assignedFolders.length}
              </span>
            )}
          </button>

          {folderTooltipPos &&
            assignedFolders.length > 0 &&
            createPortal(
              <div
                style={{
                  position: 'fixed',
                  top: `${folderTooltipPos.top}px`,
                  right: `${folderTooltipPos.right}px`,
                  transform: 'translateY(-100%)',
                  zIndex: 1300,
                  pointerEvents: 'none',
                }}
                className="min-w-[170px] max-w-[280px] rounded-xl bg-slate-900/95 dark:bg-slate-800/98 backdrop-blur-md border border-primary-cyan/35 shadow-xl p-2.5 flex flex-col gap-1.5"
              >
                <div className="text-[0.66rem] font-bold text-slate-400 uppercase tracking-wider">
                  저장된 폴더 ({assignedFolders.length})
                </div>
                <div className="flex flex-col gap-1">
                  {assignedFolders.map((f) => {
                    const style = getFolderColorStyle(f.color);
                    const fullPath = getFolderPathLabel(folders, f.id);
                    return (
                      <div
                        key={f.id}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${style.textClass}`}
                      >
                        <FolderIcon size={12} className="shrink-0" />
                        <span className="truncate">{fullPath}</span>
                      </div>
                    );
                  })}
                </div>
              </div>,
              document.body,
            )}

          {!item.isScanned && (
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              title="패턴 상세 분석"
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface hover:bg-primary-cyan/15 border border-glass-border hover:border-primary-cyan/35 text-[0.72rem] font-bold text-main hover:text-primary-cyan transition-colors cursor-pointer"
            >
              <ChartBarIcon size={13} />
              <span>분석</span>
            </button>
          )}

          {item.itemType === 'PERSONAL' && onDeletePersonal && (
            <button
              type="button"
              onClick={() => onDeletePersonal(item)}
              title={item.isScanned ? '스캔 기록 삭제' : '분석 기록 삭제'}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-dim hover:text-error hover:bg-error/10 bg-transparent border-none cursor-pointer transition-colors"
            >
              <TrashIcon size={14} />
            </button>
          )}

          {/* Mobile Expand Chevron */}
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-label="번호 펼치기"
            className="inline-flex lg:hidden p-1 text-dim bg-transparent border-none cursor-pointer"
          >
            <ChevronDownIcon
              size={15}
              className={`transition-transform duration-150 ${
                mobileExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Mobile Tap-Accordion Panel (Numbers + Actions) */}
      {mobileExpanded && (
        <div className="lg:hidden px-3 pb-3 pt-2 border-t border-glass-border flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              {main6.map((n) => {
                const {
                  className: matchClass,
                  style: ballStyle,
                  title,
                } = getArchiveBallPresentation(n);
                return (
                  <span
                    key={n}
                    title={title}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${matchClass}`}
                    style={ballStyle}
                  >
                    {n}
                  </span>
                );
              })}
            </div>
            <div className="sm:hidden">{renderRankBadge()}</div>
          </div>

          {assignedFolders.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {assignedFolders.map((f) => {
                const style = getFolderColorStyle(f.color);
                const fullPath = getFolderPathLabel(folders, f.id);
                return (
                  <span
                    key={f.id}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[0.65rem] font-semibold ${style.badgeClass}`}
                  >
                    <FolderIcon size={10} className="shrink-0" />
                    <span>{fullPath}</span>
                  </span>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            {linkedItems.length > 0 &&
              onJumpToLinked &&
              linkedItems.map((li) => (
                <button
                  key={li.itemKey}
                  type="button"
                  onClick={() => onJumpToLinked(li)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                    li.itemType === 'ALGORITHM'
                      ? 'bg-primary-cyan/12 border-primary-cyan/35 text-primary-cyan'
                      : 'bg-primary-purple/12 border-primary-purple/35 text-primary-purple'
                  }`}
                >
                  <LinkIcon size={12} />
                  <span className="truncate max-w-[180px]">
                    {li.itemType === 'ALGORITHM'
                      ? `원본: ${li.episode}회 · ${li.alias || getArchiveDefaultTitle(li)}`
                      : `연결: ${li.episode}회 · ${li.alias || getArchiveDefaultTitle(li)}`}
                  </span>
                </button>
              ))}
            <button
              type="button"
              onClick={handleCopyClick}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-glass-border text-xs font-semibold text-main cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
              <span>{copied ? '복사됨' : '복사'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenFolderAssign(item)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-glass-border text-xs font-semibold text-main cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderIcon size={13} />
              <span>폴더 담기</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAliasDraft(item.alias ?? '');
                setIsEditingAlias(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-glass-border text-xs font-semibold text-main cursor-pointer whitespace-nowrap shrink-0"
            >
              <PencilIcon size={13} />
              <span>별칭</span>
            </button>
            {!item.isScanned && (
              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary-cyan/15 border border-primary-cyan/35 text-xs font-bold text-primary-cyan cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChartBarIcon size={13} />
                <span>패턴 분석</span>
              </button>
            )}
            {item.itemType === 'PERSONAL' && onDeletePersonal && (
              <button
                type="button"
                onClick={() => onDeletePersonal(item)}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-error/10 border border-error/25 text-xs font-semibold text-error cursor-pointer whitespace-nowrap shrink-0"
              >
                <TrashIcon size={13} />
                <span>삭제</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
