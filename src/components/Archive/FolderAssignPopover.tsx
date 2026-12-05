import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ARCHIVE_FOLDER_COLORS,
  flattenFolderTree,
  getFolderColorStyle,
  type ArchiveFolder,
  type ArchiveFolderColor,
} from '../../types/archive';
import {
  CheckIcon,
  CloseIcon,
  FolderIcon,
  FolderPlusIcon,
} from './ArchiveIcons';
import { CustomSelect } from '../CustomSelect';

interface FolderAssignPopoverProps {
  isOpen: boolean;
  title: string;
  folders: ArchiveFolder[];
  selectedFolderIds: number[];
  onClose: () => void;
  onSave: (folderIds: number[]) => Promise<void>;
  onCreateFolder: (
    name: string,
    color: ArchiveFolderColor,
    parentId?: number | null,
  ) => Promise<ArchiveFolder | null>;
}

export const FolderAssignPopover: React.FC<FolderAssignPopoverProps> = (
  props,
) => {
  if (!props.isOpen) return null;
  return <FolderAssignPopoverContent {...props} />;
};

const FolderAssignPopoverContent: React.FC<FolderAssignPopoverProps> = ({
  title,
  folders,
  selectedFolderIds,
  onClose,
  onSave,
  onCreateFolder,
}) => {
  const [checkedIds, setCheckedIds] = useState<number[]>(selectedFolderIds);
  const [saving, setSaving] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<ArchiveFolderColor>('cyan');
  const [newParentId, setNewParentId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  const flatFolders = useMemo(() => flattenFolderTree(folders), [folders]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const toggleId = (id: number) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleCreate = async () => {
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      const created = await onCreateFolder(
        newName.trim(),
        newColor,
        newParentId,
      );
      if (created) {
        setCheckedIds((prev) =>
          prev.includes(created.id) ? prev : [...prev, created.id],
        );
        setNewName('');
        setNewParentId(null);
        setShowCreate(false);
      }
    } finally {
      setCreating(false);
    }
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave(checkedIds);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay z-[1150]! items-end sm:items-center!"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-card admin-modal-content max-w-[420px]! w-full text-left! rounded-t-3xl sm:rounded-2xl!">
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-glass-border">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary-cyan/12 text-primary-cyan border border-primary-cyan/25 shrink-0">
              <FolderIcon size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="m-0 text-sm font-bold text-main">폴더에 담기</h3>
              <p className="m-0 text-[0.72rem] text-muted truncate">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-lg text-dim hover:text-main hover:bg-surface-hover bg-transparent border-none cursor-pointer"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <p className="m-0 mb-2.5 text-[0.74rem] text-dim">
          하나의 예측을 여러 커스텀 폴더에 중복 저장할 수 있습니다.
        </p>

        {/* Folder Checkbox List (N-depth indented) */}
        <div className="max-h-[240px] overflow-y-auto flex flex-col gap-1.5 mb-3 pr-1">
          {flatFolders.length === 0 ? (
            <div className="py-6 text-center text-xs text-dim rounded-xl bg-surface border border-glass-border">
              아직 만든 폴더가 없습니다. 아래에서 새 폴더를 만들어 보세요.
            </div>
          ) : (
            flatFolders.map(({ folder, depth }) => {
              const checked = checkedIds.includes(folder.id);
              const colorStyle = getFolderColorStyle(folder.color);
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => toggleId(folder.id)}
                  style={{ paddingLeft: `${12 + Math.min(depth, 5) * 16}px` }}
                  className={`w-full flex items-center justify-between gap-2.5 pr-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                    checked
                      ? 'bg-primary-cyan/10 border-primary-cyan/40 text-main'
                      : 'bg-surface border-glass-border text-muted hover:bg-surface-hover'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${colorStyle.dotClass}`}
                    />
                    <span className="text-xs sm:text-sm font-semibold truncate">
                      {folder.name}
                    </span>
                  </div>
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-md border shrink-0 transition-colors ${
                      checked
                        ? 'bg-primary-cyan border-primary-cyan text-white'
                        : 'bg-transparent border-glass-border text-transparent'
                    }`}
                  >
                    <CheckIcon size={12} />
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Inline Quick Create Folder */}
        {showCreate ? (
          <div className="p-3 rounded-xl bg-surface border border-glass-border mb-3 flex flex-col gap-2">
            {flatFolders.length > 0 && (
              <CustomSelect
                value={newParentId !== null ? String(newParentId) : ''}
                onChange={(val) => setNewParentId(val ? Number(val) : null)}
                options={[
                  { value: '', label: '상위 폴더 없음 (최상위)' },
                  ...flatFolders.map(({ folder, pathLabel }) => ({
                    value: String(folder.id),
                    label: pathLabel,
                    labelClassName: getFolderColorStyle(folder.color).textClass,
                  })),
                ]}
                className="w-full"
                buttonClassName="py-1.5 text-xs!"
              />
            )}
            <input
              type="text"
              maxLength={30}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
              }}
              placeholder="새 폴더 이름 (최대 30자)"
              className="w-full px-3 py-2 rounded-lg bg-card border border-glass-border text-xs text-main focus:outline-none focus:border-primary-cyan"
              autoFocus
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {ARCHIVE_FOLDER_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setNewColor(c.id)}
                    aria-label={c.label}
                    className={`h-5 w-5 rounded-full ${c.dotClass} border-none cursor-pointer transition-transform ${
                      newColor === c.id
                        ? 'ring-2 ring-offset-2 ring-offset-surface ring-primary-cyan scale-110'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-2.5 py-1 rounded-lg text-xs text-dim hover:text-main bg-transparent border-none cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={!newName.trim() || creating}
                  className="px-3 py-1 rounded-lg text-xs font-bold bg-primary-cyan text-white border-none cursor-pointer disabled:opacity-40"
                >
                  {creating ? '생성 중' : '추가'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="w-full mb-3 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-dashed border-glass-border hover:border-primary-cyan/50 bg-transparent text-xs font-semibold text-muted hover:text-primary-cyan transition-colors cursor-pointer"
          >
            <FolderPlusIcon size={14} />
            <span>새 폴더 만들기</span>
          </button>
        )}

        {/* Footer Actions */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-neon btn-outline flex-1 py-2 text-xs sm:text-sm cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving}
            className="btn-neon btn-cyan flex-1 py-2 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
          >
            {saving ? '저장 중...' : `적용 (${checkedIds.length}개 폴더)`}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
