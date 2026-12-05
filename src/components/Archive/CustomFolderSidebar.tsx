import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ARCHIVE_FOLDER_COLORS,
  buildFolderTree,
  getFolderColorStyle,
  type ArchiveFolder,
  type ArchiveFolderColor,
  type ArchiveFolderNode,
} from '../../types/archive';
import {
  ArchiveBoxIcon,
  ChevronDownIcon,
  CloseIcon,
  FolderIcon,
  FolderPlusIcon,
  InboxIcon,
  PencilIcon,
  TrashIcon,
} from './ArchiveIcons';
import { TruncatedTooltipText } from './TruncatedTooltipText';

export type CustomFolderSelection = 'ALL' | 'UNCATEGORIZED' | number;

interface CustomFolderSidebarProps {
  folders: ArchiveFolder[];
  selected: CustomFolderSelection;
  totalCount: number;
  uncategorizedCount: number;
  folderCounts: Map<number, number>;
  onSelect: (sel: CustomFolderSelection) => void;
  onCreateFolder: (
    name: string,
    color: ArchiveFolderColor,
    parentId?: number | null,
  ) => Promise<ArchiveFolder | null>;
  onUpdateFolder: (
    folderId: number,
    patch: {
      name?: string;
      color?: ArchiveFolderColor;
      parentId?: number | null;
    },
  ) => Promise<void>;
  onDeleteFolder: (folderId: number) => Promise<void>;
  onDropItemsToFolder: (folderId: number, rawPayload: string) => Promise<void>;
}

const FOLDER_DRAG_MIME = 'application/x-hactto-folder-id';
const ITEM_DRAG_MIME = 'application/x-hactto-archive';

export const CustomFolderSidebar: React.FC<CustomFolderSidebarProps> = ({
  folders,
  selected,
  totalCount,
  uncategorizedCount,
  folderCounts,
  onSelect,
  onCreateFolder,
  onUpdateFolder,
  onDeleteFolder,
  onDropItemsToFolder,
}) => {
  // Modal state for Create / Edit folder (never squeezed inside narrow sidebar)
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT' | null>(null);
  const [targetParentId, setTargetParentId] = useState<number | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState<ArchiveFolderColor>('cyan');
  const [submitting, setSubmitting] = useState(false);

  const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());
  const [dragOverFolderId, setDragOverFolderId] = useState<
    number | 'ROOT' | null
  >(null);
  const [draggingFolderId, setDraggingFolderId] = useState<number | null>(null);

  const folderTree = useMemo(() => buildFolderTree(folders), [folders]);

  useEffect(() => {
    if (!modalMode) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalMode(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalMode]);

  const toggleCollapse = (folderId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  const openCreateModal = (parentId: number | null, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setModalMode('CREATE');
    setTargetParentId(parentId);
    setEditingFolderId(null);
    setFormName('');
    setFormColor('cyan');
    if (parentId !== null) {
      setCollapsedIds((prev) => {
        if (!prev.has(parentId)) return prev;
        const next = new Set(prev);
        next.delete(parentId);
        return next;
      });
    }
  };

  const openEditModal = (folder: ArchiveFolder, e: React.MouseEvent) => {
    e.stopPropagation();
    setModalMode('EDIT');
    setEditingFolderId(folder.id);
    setTargetParentId(folder.parentId);
    setFormName(folder.name);
    setFormColor((folder.color as ArchiveFolderColor) || 'cyan');
  };

  const handleModalSubmit = async () => {
    const trimmed = formName.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      if (modalMode === 'CREATE') {
        const created = await onCreateFolder(
          trimmed,
          formColor,
          targetParentId,
        );
        if (created) setModalMode(null);
      } else if (modalMode === 'EDIT' && editingFolderId !== null) {
        await onUpdateFolder(editingFolderId, {
          name: trimmed,
          color: formColor,
        });
        setModalMode(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderFolderNode = (node: ArchiveFolderNode): React.ReactNode => {
    const { folder, depth, children } = node;
    const isSelected = selected === folder.id;
    const isDragOver = dragOverFolderId === folder.id;
    const colorStyle = getFolderColorStyle(folder.color);
    const count = folderCounts.get(folder.id) ?? 0;
    const hasChildren = children.length > 0;
    const isCollapsed = collapsedIds.has(folder.id);

    return (
      <div key={folder.id} className="relative flex flex-col">
        {/* Horizontal branch tick connecting parent vertical line to child row */}
        {depth > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-2 top-[15px] w-2 h-px bg-glass-border"
          />
        )}
        <div
          draggable
          onDragStart={(e) => {
            e.stopPropagation();
            setDraggingFolderId(folder.id);
            e.dataTransfer.setData(FOLDER_DRAG_MIME, String(folder.id));
            e.dataTransfer.effectAllowed = 'move';

            const ghost = document.createElement('div');
            ghost.style.position = 'fixed';
            ghost.style.top = '-9999px';
            ghost.style.left = '-9999px';
            ghost.style.padding = '5px 11px';
            ghost.style.borderRadius = '9999px';
            ghost.style.background = '#111827';
            ghost.style.color = '#f8fafc';
            ghost.style.border = '1px solid rgba(56, 189, 248, 0.55)';
            ghost.style.fontSize = '12px';
            ghost.style.fontWeight = '700';
            ghost.style.maxWidth = '180px';
            ghost.style.whiteSpace = 'nowrap';
            ghost.style.overflow = 'hidden';
            ghost.style.textOverflow = 'ellipsis';
            ghost.textContent = folder.name;
            document.body.appendChild(ghost);
            e.dataTransfer.setDragImage(ghost, 12, 12);
            requestAnimationFrame(() => ghost.remove());
          }}
          onDragEnd={() => {
            setDraggingFolderId(null);
            setDragOverFolderId(null);
          }}
          onClick={() => onSelect(folder.id)}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const isFolderDrag =
              e.dataTransfer.types.includes(FOLDER_DRAG_MIME);
            e.dataTransfer.dropEffect = isFolderDrag ? 'move' : 'copy';
            if (dragOverFolderId !== folder.id) {
              setDragOverFolderId(folder.id);
            }
          }}
          onDragLeave={(e) => {
            e.stopPropagation();
            if (dragOverFolderId === folder.id) {
              setDragOverFolderId(null);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragOverFolderId(null);
            setDraggingFolderId(null);

            const draggedFolderRaw = e.dataTransfer.getData(FOLDER_DRAG_MIME);
            if (draggedFolderRaw) {
              const draggedId = Number(draggedFolderRaw);
              if (Number.isFinite(draggedId) && draggedId !== folder.id) {
                void onUpdateFolder(draggedId, { parentId: folder.id });
              }
              return;
            }

            const payload = e.dataTransfer.getData(ITEM_DRAG_MIME);
            if (payload) {
              void onDropItemsToFolder(folder.id, payload);
            }
          }}
          className={`group flex items-center justify-between gap-1 ${
            depth > 0 ? 'px-1.5' : 'px-2.5'
          } py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer select-none ${
            isDragOver
              ? 'bg-primary-cyan/20 border-primary-cyan ring-2 ring-primary-cyan/40'
              : isSelected
                ? 'bg-primary-cyan/12 border-primary-cyan/35'
                : 'bg-transparent border-transparent hover:bg-surface'
          }`}
        >
          <div className="flex items-center gap-1 min-w-0 flex-1">
            {hasChildren && (
              <button
                type="button"
                onClick={(e) => toggleCollapse(folder.id, e)}
                aria-label={isCollapsed ? '하위 폴더 펼치기' : '하위 폴더 접기'}
                className="p-0.5 -ml-0.5 rounded text-dim hover:text-main bg-transparent border-none cursor-pointer inline-flex shrink-0"
              >
                <ChevronDownIcon
                  size={11}
                  className={`transition-transform duration-150 ${
                    isCollapsed ? '-rotate-90' : ''
                  }`}
                />
              </button>
            )}
            <TruncatedTooltipText
              text={folder.name}
              className={`min-w-0 flex-1 ${colorStyle.textClass}`}
            />
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <div className="hidden group-hover:flex items-center gap-0.5">
              <button
                type="button"
                onClick={(e) => openCreateModal(folder.id, e)}
                title="하위 폴더 추가"
                className="p-1 rounded text-dim hover:text-primary-cyan bg-transparent border-none cursor-pointer"
              >
                <FolderPlusIcon size={12} />
              </button>
              <button
                type="button"
                onClick={(e) => openEditModal(folder, e)}
                title="폴더 수정"
                className="p-1 rounded text-dim hover:text-primary-cyan bg-transparent border-none cursor-pointer"
              >
                <PencilIcon size={11} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void onDeleteFolder(folder.id);
                }}
                title="폴더 삭제"
                className="p-1 rounded text-dim hover:text-error bg-transparent border-none cursor-pointer"
              >
                <TrashIcon size={11} />
              </button>
            </div>
            <span className="text-[0.68rem] tabular-nums opacity-75 group-hover:hidden pl-1">
              {count}
            </span>
          </div>
        </div>

        {/* Children Tree with compact indent & vertical guide line */}
        {hasChildren && !isCollapsed && (
          <div className="ml-2 pl-2 border-l border-glass-border flex flex-col gap-0.5 mt-0.5">
            {children.map((child) => renderFolderNode(child))}
          </div>
        )}
      </div>
    );
  };

  const parentFolderName =
    targetParentId !== null
      ? (folders.find((f) => f.id === targetParentId)?.name ?? null)
      : null;

  return (
    <div className="bento-card p-3.5 flex flex-col gap-3">
      {/* Header — compact & single-line */}
      <div className="flex items-center justify-between gap-1.5 pb-2.5 border-b border-glass-border">
        <div className="flex items-center gap-1.5 min-w-0">
          <FolderIcon size={14} className="text-primary-cyan shrink-0" />
          <h2 className="m-0 text-xs font-extrabold tracking-tight text-main whitespace-nowrap">
            내 폴더
          </h2>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal(null)}
          title="새 폴더 만들기"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary-cyan/10 hover:bg-primary-cyan/20 text-primary-cyan border border-primary-cyan/25 text-[0.68rem] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <FolderPlusIcon size={12} />
          <span>새 폴더</span>
        </button>
      </div>

      {/* Smart Views */}
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onSelect('ALL')}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            selected === 'ALL'
              ? 'bg-primary-cyan/12 border-primary-cyan/35 text-primary-cyan'
              : 'bg-transparent border-transparent text-muted hover:bg-surface hover:text-main'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <ArchiveBoxIcon size={14} className="shrink-0" />
            <span className="truncate whitespace-nowrap">전체 보관함</span>
          </span>
          <span className="text-[0.68rem] tabular-nums opacity-80 shrink-0">
            {totalCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelect('UNCATEGORIZED')}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            selected === 'UNCATEGORIZED'
              ? 'bg-primary-cyan/12 border-primary-cyan/35 text-primary-cyan'
              : 'bg-transparent border-transparent text-muted hover:bg-surface hover:text-main'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <InboxIcon size={14} className="shrink-0" />
            <span className="truncate whitespace-nowrap">미분류</span>
          </span>
          <span className="text-[0.68rem] tabular-nums opacity-80 shrink-0">
            {uncategorizedCount}
          </span>
        </button>
      </div>

      {/* Drop to Root Zone (shown while dragging a nested folder) */}
      {draggingFolderId !== null && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (dragOverFolderId !== 'ROOT') setDragOverFolderId('ROOT');
          }}
          onDragLeave={() => {
            if (dragOverFolderId === 'ROOT') setDragOverFolderId(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverFolderId(null);
            setDraggingFolderId(null);
            const draggedRaw = e.dataTransfer.getData(FOLDER_DRAG_MIME);
            if (draggedRaw) {
              const draggedId = Number(draggedRaw);
              if (Number.isFinite(draggedId)) {
                void onUpdateFolder(draggedId, { parentId: null });
              }
            }
          }}
          className={`px-2.5 py-2 rounded-xl border border-dashed text-center text-[0.7rem] font-bold transition-colors ${
            dragOverFolderId === 'ROOT'
              ? 'bg-primary-cyan/15 border-primary-cyan text-primary-cyan'
              : 'bg-surface/60 border-glass-border text-dim'
          }`}
        >
          최상위(루트) 폴더로 이동
        </div>
      )}

      {/* N-depth Custom Folders Tree */}
      <div className="border-t border-glass-border pt-2.5 flex flex-col gap-0.5">
        {folderTree.length === 0 ? (
          <p className="m-0 px-2 py-3 text-[0.72rem] text-dim text-center leading-relaxed">
            폴더를 만들고 예측 항목을
            <br />
            드래그해 정리해 보세요.
          </p>
        ) : (
          folderTree.map((node) => renderFolderNode(node))
        )}
      </div>

      <div className="hidden xl:block pt-2 border-t border-glass-border text-[0.68rem] text-dim leading-snug">
        항목을 폴더로 드래그해 담거나, 폴더끼리 드래그해 하위 폴더를 구성할 수
        있습니다.
      </div>

      {/* Create / Edit Folder Modal */}
      {modalMode &&
        createPortal(
          <div
            className="admin-modal-overlay z-[1160]!"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalMode(null);
            }}
          >
            <div className="glass-card admin-modal-content max-w-[380px]! w-full text-left!">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-glass-border">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary-cyan/12 text-primary-cyan border border-primary-cyan/25 shrink-0">
                    <FolderPlusIcon size={16} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="m-0 text-sm font-bold text-main">
                      {modalMode === 'EDIT'
                        ? '폴더 수정'
                        : parentFolderName
                          ? '하위 폴더 만들기'
                          : '새 폴더 만들기'}
                    </h3>
                    {modalMode === 'CREATE' && parentFolderName && (
                      <p className="m-0 text-[0.72rem] text-muted truncate">
                        상위 폴더: {parentFolderName}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  aria-label="닫기"
                  className="p-1 rounded-lg text-dim hover:text-main hover:bg-surface-hover bg-transparent border-none cursor-pointer"
                >
                  <CloseIcon size={16} />
                </button>
              </div>

              <div className="flex flex-col gap-3.5 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">
                    폴더 이름
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleModalSubmit();
                    }}
                    placeholder="폴더 이름을 입력하세요 (최대 30자)"
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-glass-border text-sm text-main placeholder:text-dim focus:outline-none focus:border-primary-cyan"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted mb-2">
                    폴더 색상
                  </label>
                  <div className="flex items-center gap-2.5">
                    {ARCHIVE_FOLDER_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setFormColor(c.id)}
                        aria-label={c.label}
                        title={c.label}
                        className={`h-7 w-7 rounded-full ${c.dotClass} border-none cursor-pointer transition-transform ${
                          formColor === c.id
                            ? 'ring-2 ring-offset-2 ring-offset-card ring-primary-cyan scale-110'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="btn-neon btn-outline flex-1 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => void handleModalSubmit()}
                  disabled={!formName.trim() || submitting}
                  className="btn-neon btn-cyan flex-1 py-2 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? '저장 중...'
                    : modalMode === 'EDIT'
                      ? '저장'
                      : '만들기'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
