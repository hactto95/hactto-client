import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import { PersonalAnalysisCard } from '../../components/PersonalAnalysisCard';
import { PremiumInsightCard } from '../../components/PremiumInsightCard';
import { PremiumSlipAnalysisSection } from '../../components/PremiumSlipAnalysisModal';
import {
  CustomFolderSidebar,
  type CustomFolderSelection,
} from '../../components/Archive/CustomFolderSidebar';
import {
  SystemFolderSidebar,
  type SystemFolderFilters,
} from '../../components/Archive/SystemFolderSidebar';
import { ArchiveListItem } from '../../components/Archive/ArchiveListItem';
import { FolderAssignPopover } from '../../components/Archive/FolderAssignPopover';
import { ArchiveBadge } from '../../components/Archive/ArchiveBadge';
import {
  ArchiveBoxIcon,
  CloseIcon,
  CopyIcon,
  FilterSlidersIcon,
  FolderIcon,
  LinkIcon,
  PanelToggleIcon,
  SearchIcon,
} from '../../components/Archive/ArchiveIcons';
import {
  addItemsToFolder,
  createArchiveFolder,
  deleteArchiveFolder,
  deletePersonalArchiveItem,
  fetchArchive,
  fetchArchiveItemDetail,
  syncItemFolders,
  updateArchiveFolder,
  updateItemAlias,
} from '../../services/archiveApi';
import {
  getArchiveDefaultTitle,
  getDescendantFolderIds,
  getFolderColorStyle,
  getFolderPathLabel,
  getItemAlgorithmKey,
  getItemRankKey,
  normalizeComboKey,
  type ArchiveFolder,
  type ArchiveFolderColor,
  type ArchiveItemDetail,
  type ArchiveItemSummary,
  type ArchiveItemType,
} from '../../types/archive';
import { exportArchiveItemsCsv } from '../../utils/statsUtils';

export function History() {
  const { showAlert, showConfirm } = useApp();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [folders, setFolders] = useState<ArchiveFolder[]>([]);
  const [items, setItems] = useState<ArchiveItemSummary[]>([]);

  // Left & Right Filters
  const [selectedFolder, setSelectedFolder] =
    useState<CustomFolderSelection>('ALL');
  const [systemFilters, setSystemFilters] = useState<SystemFolderFilters>({
    episode: null,
    year: null,
    rank: null,
    algorithm: null,
  });
  const [searchQuery, setSearchQuery] = useState('');

  // Desktop 1280px collapsible sidebars + Mobile drawers
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState<
    'FOLDERS' | 'FILTERS' | null
  >(null);

  // Multi-select & linked highlight
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [highlightedItemKey, setHighlightedItemKey] = useState<string | null>(
    null,
  );

  // Folder assign modal target (single item or bulk)
  const [folderAssignTarget, setFolderAssignTarget] =
    useState<ArchiveItemSummary | null>(null);
  const [bulkFolderAssignOpen, setBulkFolderAssignOpen] = useState(false);

  // Detail modal (lazy-loaded + memory cached)
  const detailCacheRef = useRef<Map<string, ArchiveItemDetail>>(new Map());
  const [detailTarget, setDetailTarget] = useState<ArchiveItemSummary | null>(
    null,
  );
  const [detailData, setDetailData] = useState<ArchiveItemDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadArchive = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await fetchArchive();
      setFolders(res.folders);
      setItems(res.items);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '아카이브 데이터를 불러오지 못했습니다.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showAlert]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const timer = window.setTimeout(() => {
      void loadArchive();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, navigate, loadArchive]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (detailTarget) {
          setDetailTarget(null);
          setDetailData(null);
        } else if (mobileDrawer) {
          setMobileDrawer(null);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [detailTarget, mobileDrawer]);

  // Folder counts (including all N-depth descendants per folder)
  const { uncategorizedCount, folderCounts } = useMemo(() => {
    let uncat = 0;
    for (const item of items) {
      if (item.folderIds.length === 0) uncat++;
    }
    const map = new Map<number, number>();
    for (const folder of folders) {
      const subtreeIds = getDescendantFolderIds(folders, folder.id);
      let count = 0;
      for (const item of items) {
        if (item.folderIds.some((fid) => subtreeIds.has(fid))) {
          count++;
        }
      }
      map.set(folder.id, count);
    }
    return { uncategorizedCount: uncat, folderCounts: map };
  }, [items, folders]);

  // Items scoped by left custom folder (includes N-depth subfolders)
  const folderScopedItems = useMemo(() => {
    if (selectedFolder === 'ALL') return items;
    if (selectedFolder === 'UNCATEGORIZED') {
      return items.filter((i) => i.folderIds.length === 0);
    }
    const subtreeIds = getDescendantFolderIds(folders, selectedFolder);
    return items.filter((i) => i.folderIds.some((fid) => subtreeIds.has(fid)));
  }, [items, folders, selectedFolder]);

  // Final filtered items (Left Custom Folder ∩ Right System Filters ∩ Search)
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return folderScopedItems.filter((item) => {
      if (
        systemFilters.episode !== null &&
        item.episode !== systemFilters.episode
      ) {
        return false;
      }
      if (systemFilters.year !== null && item.year !== systemFilters.year) {
        return false;
      }
      if (
        systemFilters.rank !== null &&
        getItemRankKey(item) !== systemFilters.rank
      ) {
        return false;
      }
      if (
        systemFilters.algorithm !== null &&
        getItemAlgorithmKey(item).key !== systemFilters.algorithm
      ) {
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
      return true;
    });
  }, [folderScopedItems, systemFilters, searchQuery]);

  // 1:N bidirectional link map between ALGORITHM (생성) and PERSONAL (분석) by normalized 6 numbers
  const { linkedAlgosByKey, linkedPersonalsByKey } = useMemo(() => {
    const algoByCombo = new Map<string, ArchiveItemSummary[]>();
    const personalByCombo = new Map<string, ArchiveItemSummary[]>();

    for (const item of items) {
      if (item.numbers.length < 6) continue;
      const combo = normalizeComboKey(item.numbers);
      const bucket =
        item.itemType === 'ALGORITHM' ? algoByCombo : personalByCombo;
      const list = bucket.get(combo) ?? [];
      list.push(item);
      bucket.set(combo, list);
    }

    const orderMatches = (
      candidates: ArchiveItemSummary[] | undefined,
      episode: number,
    ): ArchiveItemSummary[] => {
      if (!candidates || candidates.length === 0) return [];
      return [...candidates].sort((a, b) => {
        const aSame = a.episode === episode ? 1 : 0;
        const bSame = b.episode === episode ? 1 : 0;
        if (aSame !== bSame) return bSame - aSame;
        return b.episode - a.episode;
      });
    };

    const algoMap = new Map<string, ArchiveItemSummary[]>();
    const personalMap = new Map<string, ArchiveItemSummary[]>();

    for (const item of items) {
      if (item.numbers.length < 6) continue;
      const combo = normalizeComboKey(item.numbers);
      if (item.itemType === 'PERSONAL') {
        const matches = orderMatches(algoByCombo.get(combo), item.episode);
        if (matches.length > 0) algoMap.set(item.itemKey, matches);
      } else {
        const matches = orderMatches(personalByCombo.get(combo), item.episode);
        if (matches.length > 0) personalMap.set(item.itemKey, matches);
      }
    }

    return { linkedAlgosByKey: algoMap, linkedPersonalsByKey: personalMap };
  }, [items]);

  const handleJumpToLinked = (target: ArchiveItemSummary) => {
    const isVisible = filteredItems.some((i) => i.itemKey === target.itemKey);
    if (!isVisible) {
      setSelectedFolder('ALL');
      setSystemFilters({
        episode: null,
        year: null,
        rank: null,
        algorithm: null,
      });
      setSearchQuery('');
    }
    setHighlightedItemKey(target.itemKey);
    window.setTimeout(
      () => {
        const el = document.getElementById(`archive-item-${target.itemKey}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
      isVisible ? 20 : 120,
    );
    window.setTimeout(() => {
      setHighlightedItemKey((curr) => (curr === target.itemKey ? null : curr));
    }, 2400);
  };

  const activeSystemFilterCount = useMemo(() => {
    let count = 0;
    if (systemFilters.episode !== null) count++;
    if (systemFilters.year !== null) count++;
    if (systemFilters.rank !== null) count++;
    if (systemFilters.algorithm !== null) count++;
    return count;
  }, [systemFilters]);

  const currentFolderName = useMemo(() => {
    if (selectedFolder === 'ALL') return '전체 보관함';
    if (selectedFolder === 'UNCATEGORIZED') return '미분류';
    return folders.find((f) => f.id === selectedFolder)?.name ?? '폴더';
  }, [selectedFolder, folders]);

  // CRUD & Action Handlers
  const handleCreateFolder = async (
    name: string,
    color: ArchiveFolderColor,
    parentId: number | null = null,
  ): Promise<ArchiveFolder | null> => {
    try {
      const created = await createArchiveFolder(name, color, parentId);
      setFolders((prev) => [...prev, created]);
      showAlert('success', `'${created.name}' 폴더가 생성되었습니다.`);
      return created;
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '폴더 생성에 실패했습니다.',
      );
      return null;
    }
  };

  const handleUpdateFolder = async (
    folderId: number,
    patch: {
      name?: string;
      color?: ArchiveFolderColor;
      parentId?: number | null;
    },
  ) => {
    try {
      const updated = await updateArchiveFolder(folderId, patch);
      setFolders((prev) => prev.map((f) => (f.id === folderId ? updated : f)));
      showAlert(
        'success',
        patch.parentId !== undefined
          ? '폴더 위치가 이동되었습니다.'
          : '폴더가 수정되었습니다.',
      );
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '폴더 수정에 실패했습니다.',
      );
    }
  };

  const handleDeleteFolder = async (folderId: number) => {
    const folder = folders.find((f) => f.id === folderId);
    const subtreeIds = getDescendantFolderIds(folders, folderId);
    const hasSubfolders = subtreeIds.size > 1;
    const confirmed = await showConfirm({
      title: '폴더 삭제',
      message: `'${folder?.name ?? '선택한'}' 폴더${hasSubfolders ? ' 및 하위 폴더' : ''}를 삭제할까요?\n폴더만 삭제되며 안의 예측번호 기록은 유지됩니다.`,
      confirmLabel: '삭제',
      variant: 'danger',
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteArchiveFolder(folderId);
      setFolders((prev) => prev.filter((f) => !subtreeIds.has(f.id)));
      setItems((prev) =>
        prev.map((i) => ({
          ...i,
          folderIds: i.folderIds.filter((id) => !subtreeIds.has(id)),
        })),
      );
      if (
        typeof selectedFolder === 'number' &&
        subtreeIds.has(selectedFolder)
      ) {
        setSelectedFolder('ALL');
      }
      showAlert('success', '폴더가 삭제되었습니다.');
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '폴더 삭제에 실패했습니다.',
      );
    }
  };

  const handleSyncSingleItemFolders = async (
    item: ArchiveItemSummary,
    folderIds: number[],
  ) => {
    try {
      const res = await syncItemFolders(item.itemType, item.id, folderIds);
      setItems((prev) =>
        prev.map((x) =>
          x.itemKey === item.itemKey ? { ...x, folderIds: res.folderIds } : x,
        ),
      );
      showAlert('success', '폴더 분류가 저장되었습니다.');
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '폴더 저장에 실패했습니다.',
      );
    }
  };

  const handleBulkAddToFolders = async (folderIds: number[]) => {
    if (selectedKeys.size === 0 || folderIds.length === 0) return;
    const refs = items
      .filter((i) => selectedKeys.has(i.itemKey))
      .map((i) => ({ itemType: i.itemType, itemId: i.id }));

    try {
      await Promise.all(folderIds.map((fid) => addItemsToFolder(fid, refs)));
      setItems((prev) =>
        prev.map((item) => {
          if (!selectedKeys.has(item.itemKey)) return item;
          const merged = Array.from(new Set([...item.folderIds, ...folderIds]));
          return { ...item, folderIds: merged };
        }),
      );
      setSelectedKeys(new Set());
      showAlert(
        'success',
        `${refs.length}개 항목을 선택한 폴더에 추가했습니다.`,
      );
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '일괄 폴더 추가에 실패했습니다.',
      );
    }
  };

  const handleDragStartItem = (
    e: React.DragEvent,
    item: ArchiveItemSummary,
  ) => {
    const dragItems = selectedKeys.has(item.itemKey)
      ? items
          .filter((i) => selectedKeys.has(i.itemKey))
          .map((i) => ({
            itemType: i.itemType,
            itemId: i.id,
            itemKey: i.itemKey,
          }))
      : [{ itemType: item.itemType, itemId: item.id, itemKey: item.itemKey }];

    e.dataTransfer.setData(
      'application/x-hactto-archive',
      JSON.stringify(dragItems),
    );
    e.dataTransfer.effectAllowed = 'copy';

    // Minimal drag ghost pill (only badge/count + short title)
    const ghost = document.createElement('div');
    ghost.style.position = 'fixed';
    ghost.style.top = '-9999px';
    ghost.style.left = '-9999px';
    ghost.style.display = 'inline-flex';
    ghost.style.alignItems = 'center';
    ghost.style.gap = '6px';
    ghost.style.padding = '6px 12px';
    ghost.style.borderRadius = '9999px';
    ghost.style.background = '#111827';
    ghost.style.color = '#f8fafc';
    ghost.style.border = '1px solid rgba(56, 189, 248, 0.55)';
    ghost.style.fontSize = '12px';
    ghost.style.fontWeight = '700';
    ghost.style.maxWidth = '220px';
    ghost.style.whiteSpace = 'nowrap';
    ghost.style.overflow = 'hidden';
    ghost.style.textOverflow = 'ellipsis';
    ghost.style.boxShadow = '0 8px 20px rgba(0,0,0,0.35)';

    if (dragItems.length > 1) {
      ghost.textContent = `${dragItems.length}개 항목 담기`;
    } else {
      const tag = item.itemType === 'ALGORITHM' ? '생성' : '분석';
      const title = item.alias || getArchiveDefaultTitle(item);
      ghost.textContent = `[${tag}] ${title}`;
    }

    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 14, 14);
    requestAnimationFrame(() => ghost.remove());
  };

  const handleDropItemsToFolder = async (
    folderId: number,
    rawPayload: string,
  ) => {
    try {
      const parsed = JSON.parse(rawPayload) as Array<{
        itemType: ArchiveItemType;
        itemId: number;
        itemKey: string;
      }>;
      if (!Array.isArray(parsed) || parsed.length === 0) return;
      await addItemsToFolder(
        folderId,
        parsed.map((p) => ({ itemType: p.itemType, itemId: p.itemId })),
      );
      const movedKeys = new Set(parsed.map((p) => p.itemKey));
      setItems((prev) =>
        prev.map((item) => {
          if (!movedKeys.has(item.itemKey)) return item;
          if (item.folderIds.includes(folderId)) return item;
          return { ...item, folderIds: [...item.folderIds, folderId] };
        }),
      );
      const targetFolder = folders.find((f) => f.id === folderId);
      showAlert(
        'success',
        `${parsed.length}개 항목을 '${targetFolder?.name ?? '폴더'}'에 추가했습니다.`,
      );
    } catch {
      showAlert('error', '폴더에 항목을 추가하는 중 오류가 발생했습니다.');
    }
  };

  const handleSaveAlias = async (
    item: ArchiveItemSummary,
    alias: string | null,
  ) => {
    try {
      const res = await updateItemAlias(item.itemType, item.id, alias);
      setItems((prev) =>
        prev.map((x) =>
          x.itemKey === item.itemKey ? { ...x, alias: res.alias } : x,
        ),
      );
      showAlert('success', '별칭이 저장되었습니다.');
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '별칭 저장에 실패했습니다.',
      );
    }
  };

  const handleDeletePersonal = async (item: ArchiveItemSummary) => {
    const confirmed = await showConfirm({
      title: '분석 기록 삭제',
      message: `'${item.alias || getArchiveDefaultTitle(item)}' 분석 기록을 삭제할까요?\n삭제된 기록은 복구할 수 없습니다.`,
      confirmLabel: '삭제',
      variant: 'danger',
    });
    if (!confirmed) {
      return;
    }
    try {
      await deletePersonalArchiveItem(item.id);
      setItems((prev) => prev.filter((x) => x.itemKey !== item.itemKey));
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        next.delete(item.itemKey);
        return next;
      });
      showAlert('success', '분석 기록이 삭제되었습니다.');
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '삭제에 실패했습니다.',
      );
    }
  };

  const handleCopySingle = (item: ArchiveItemSummary) => {
    const sorted = [...item.numbers.slice(0, 6)].sort((a, b) => a - b);
    navigator.clipboard.writeText(sorted.join(', '));
    showAlert('success', `예측번호(${sorted.join(', ')})가 복사되었습니다.`);
  };

  const handleBulkCopy = () => {
    const selectedList = items.filter((i) => selectedKeys.has(i.itemKey));
    if (selectedList.length === 0) return;
    const text = selectedList
      .map((i) => {
        const nums = [...i.numbers.slice(0, 6)]
          .sort((a, b) => a - b)
          .join(', ');
        const title = i.alias || getArchiveDefaultTitle(i);
        return `${title}: ${nums}`;
      })
      .join('\n');
    navigator.clipboard.writeText(text);
    showAlert(
      'success',
      `${selectedList.length}개 예측번호 조합이 복사되었습니다.`,
    );
  };

  const handleOpenDetail = async (item: ArchiveItemSummary) => {
    setDetailTarget(item);
    const cached = detailCacheRef.current.get(item.itemKey);
    if (cached) {
      setDetailData(cached);
      return;
    }
    setDetailData(null);
    setDetailLoading(true);
    try {
      const detail = await fetchArchiveItemDetail(item.itemType, item.id);
      detailCacheRef.current.set(item.itemKey, detail);
      setDetailData(detail);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '상세 분석 데이터를 불러오지 못했습니다.',
      );
      setDetailTarget(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleSelect = (itemKey: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(itemKey)) next.delete(itemKey);
      else next.add(itemKey);
      return next;
    });
  };

  const gridColsClass =
    showLeftPanel && showRightPanel
      ? 'xl:grid-cols-[196px_minmax(0,1fr)_196px]'
      : showLeftPanel
        ? 'xl:grid-cols-[196px_minmax(0,1fr)]'
        : showRightPanel
          ? 'xl:grid-cols-[minmax(0,1fr)_196px]'
          : 'xl:grid-cols-1';

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-cyan/12 border border-primary-cyan/25 text-primary-cyan text-xs font-bold mb-2">
            <ArchiveBoxIcon size={13} />
            <span>보관함 · 아카이빙</span>
          </span>
          <h1 className="m-0 text-2xl sm:text-3xl font-extrabold text-main tracking-tight">
            내 예측번호 아카이브
          </h1>
          <p className="mt-1 mb-0 text-xs sm:text-sm text-muted">
            예측 생성과 예측 분석 결과를 커스텀 폴더·시스템 필터로 정리하고,
            목록에 마우스를 올려 번호를 빠르게 확인·복사하세요.
          </p>
        </div>

        {/* Desktop Sidebar Toggles */}
        <div className="hidden xl:flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLeftPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              showLeftPanel
                ? 'bg-primary-cyan/12 border-primary-cyan/35 text-primary-cyan'
                : 'bg-surface border-glass-border text-muted hover:text-main'
            }`}
          >
            <PanelToggleIcon size={14} />
            <span>커스텀 폴더</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRightPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              showRightPanel
                ? 'bg-primary-purple/12 border-primary-purple/35 text-primary-purple'
                : 'bg-surface border-glass-border text-muted hover:text-main'
            }`}
          >
            <FilterSlidersIcon size={14} />
            <span>시스템 폴더</span>
          </button>
        </div>

        {/* Mobile/Tablet Drawer Triggers */}
        <div className="flex xl:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileDrawer('FOLDERS')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-glass-border text-xs font-bold text-main cursor-pointer"
          >
            <FolderIcon size={14} className="text-primary-cyan" />
            <span className="truncate">{currentFolderName}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawer('FILTERS')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-glass-border text-xs font-bold text-main cursor-pointer"
          >
            <FilterSlidersIcon size={14} className="text-primary-purple" />
            <span>
              시스템 필터
              {activeSystemFilterCount > 0
                ? ` (${activeSystemFilterCount})`
                : ''}
            </span>
          </button>
        </div>
      </div>

      {/* 3-Column Archiving Workspace */}
      <div className={`grid grid-cols-1 ${gridColsClass} gap-4 items-start`}>
        {/* Left: User Custom Folders */}
        {showLeftPanel && (
          <aside className="hidden xl:block sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
            <CustomFolderSidebar
              folders={folders}
              selected={selectedFolder}
              totalCount={items.length}
              uncategorizedCount={uncategorizedCount}
              folderCounts={folderCounts}
              onSelect={setSelectedFolder}
              onCreateFolder={handleCreateFolder}
              onUpdateFolder={handleUpdateFolder}
              onDeleteFolder={handleDeleteFolder}
              onDropItemsToFolder={handleDropItemsToFolder}
            />
          </aside>
        )}

        {/* Center: Unified Archive List */}
        <main className="flex flex-col gap-3 min-w-0">
          {/* Search & Summary Bar */}
          <div className="bento-card p-3 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <SearchIcon
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-dim pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="별칭, 회차, 알고리즘명, 번호 검색..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface border border-glass-border text-xs sm:text-sm text-main placeholder:text-dim focus:outline-none focus:border-primary-cyan"
                />
              </div>
              <span className="px-2.5 py-1.5 rounded-xl bg-surface border border-glass-border text-xs font-bold text-muted tabular-nums shrink-0">
                {filteredItems.length}건
              </span>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() => {
                  const targets =
                    selectedKeys.size > 0
                      ? filteredItems.filter((i) => selectedKeys.has(i.itemKey))
                      : filteredItems;
                  if (targets.length === 0) return;
                  exportArchiveItemsCsv(targets, folders);
                  showAlert(
                    'success',
                    `보관함 ${targets.length}건 CSV 파일을 다운로드했습니다.`,
                  );
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-glass-border bg-card px-3 py-1.5 text-xs font-bold text-main shadow-xs transition-colors hover:border-primary-cyan/40 hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45"
                title={
                  selectedKeys.size > 0
                    ? `선택한 ${selectedKeys.size}건 CSV 다운로드`
                    : `현재 목록 ${filteredItems.length}건 CSV 다운로드`
                }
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
                  className="text-primary-cyan"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span className="hidden sm:inline">
                  {selectedKeys.size > 0
                    ? `선택 CSV (${selectedKeys.size})`
                    : 'CSV'}
                </span>
              </button>
            </div>

            {/* Active Filter Chips */}
            {(selectedFolder !== 'ALL' || activeSystemFilterCount > 0) && (
              <div className="flex items-center gap-1.5 flex-wrap text-[0.7rem]">
                {selectedFolder !== 'ALL' && (
                  <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2 py-0.5 rounded-full bg-primary-cyan/12 border border-primary-cyan/30 text-primary-cyan font-bold">
                    <span>폴더: {currentFolderName}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFolder('ALL')}
                      className="p-0 bg-transparent border-none text-current cursor-pointer inline-flex"
                    >
                      <CloseIcon size={11} />
                    </button>
                  </span>
                )}
                {systemFilters.episode !== null && (
                  <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2 py-0.5 rounded-full bg-primary-cyan/12 border border-primary-cyan/30 text-primary-cyan font-bold">
                    <span>제 {systemFilters.episode}회차</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSystemFilters((f) => ({ ...f, episode: null }))
                      }
                      className="p-0 bg-transparent border-none text-current cursor-pointer inline-flex"
                    >
                      <CloseIcon size={11} />
                    </button>
                  </span>
                )}
                {systemFilters.year !== null && (
                  <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold">
                    <span>{systemFilters.year}년</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSystemFilters((f) => ({ ...f, year: null }))
                      }
                      className="p-0 bg-transparent border-none text-current cursor-pointer inline-flex"
                    >
                      <CloseIcon size={11} />
                    </button>
                  </span>
                )}
                {systemFilters.rank !== null && (
                  <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/12 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-bold">
                    <span>
                      {systemFilters.rank === 'NONE'
                        ? '미당첨'
                        : systemFilters.rank === 'PENDING'
                          ? '추첨 대기중'
                          : `${systemFilters.rank}등`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSystemFilters((f) => ({ ...f, rank: null }))
                      }
                      className="p-0 bg-transparent border-none text-current cursor-pointer inline-flex"
                    >
                      <CloseIcon size={11} />
                    </button>
                  </span>
                )}
                {systemFilters.algorithm !== null && (
                  <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2 py-0.5 rounded-full bg-primary-purple/12 border border-primary-purple/30 text-primary-purple font-bold">
                    <span>{systemFilters.algorithm}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSystemFilters((f) => ({ ...f, algorithm: null }))
                      }
                      className="p-0 bg-transparent border-none text-current cursor-pointer inline-flex"
                    >
                      <CloseIcon size={11} />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFolder('ALL');
                    setSystemFilters({
                      episode: null,
                      year: null,
                      rank: null,
                      algorithm: null,
                    });
                  }}
                  className="ml-auto shrink-0 whitespace-nowrap text-[0.7rem] font-bold text-dim hover:text-main bg-transparent border-none cursor-pointer"
                >
                  전체 초기화
                </button>
              </div>
            )}

            {/* Multi-select Bulk Action Bar */}
            {selectedKeys.size > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-primary-cyan/10 border border-primary-cyan/30 text-xs">
                <span className="shrink-0 whitespace-nowrap font-bold text-primary-cyan">
                  {selectedKeys.size}개 선택됨
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleBulkCopy}
                    className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-glass-border text-main font-semibold cursor-pointer hover:border-primary-cyan/40"
                  >
                    <CopyIcon size={13} />
                    <span>일괄 복사</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkFolderAssignOpen(true)}
                    className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-cyan text-white font-bold border-none cursor-pointer"
                  >
                    <FolderIcon size={13} />
                    <span>폴더에 추가</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedKeys(new Set())}
                    className="shrink-0 whitespace-nowrap px-2 py-1 text-dim hover:text-main bg-transparent border-none cursor-pointer"
                  >
                    해제
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Archive Items List */}
          {loading ? (
            <div className="bento-card p-12 text-center text-sm text-muted">
              아카이브를 불러오는 중...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bento-card p-12 text-center flex flex-col items-center gap-3">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface border border-glass-border text-dim">
                <ArchiveBoxIcon size={22} />
              </span>
              <p className="m-0 text-sm font-bold text-main">
                조건에 맞는 예측번호가 없습니다.
              </p>
              <p className="m-0 text-xs text-dim">
                예측번호 생성 또는 예측번호 분석을 실행하면 이곳에 자동으로
                아카이빙됩니다.
              </p>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => navigate('/generate')}
                  className="btn-neon btn-cyan px-4 py-2 text-xs cursor-pointer"
                >
                  예측번호 생성하기
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/analyze')}
                  className="btn-neon btn-outline px-4 py-2 text-xs cursor-pointer"
                >
                  예측번호 분석하기
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {filteredItems.map((item) => {
                const linkedItems =
                  item.itemType === 'PERSONAL'
                    ? (linkedAlgosByKey.get(item.itemKey) ?? [])
                    : (linkedPersonalsByKey.get(item.itemKey) ?? []);
                return (
                  <ArchiveListItem
                    key={item.itemKey}
                    item={item}
                    folders={folders}
                    isSelected={selectedKeys.has(item.itemKey)}
                    isHighlighted={highlightedItemKey === item.itemKey}
                    linkedItems={linkedItems}
                    onJumpToLinked={handleJumpToLinked}
                    onToggleSelect={handleToggleSelect}
                    onCopy={handleCopySingle}
                    onOpenFolderAssign={setFolderAssignTarget}
                    onOpenDetail={handleOpenDetail}
                    onSaveAlias={handleSaveAlias}
                    onDeletePersonal={handleDeletePersonal}
                    onDragStartItem={handleDragStartItem}
                  />
                );
              })}
            </div>
          )}
        </main>

        {/* Right: System Folders */}
        {showRightPanel && (
          <aside className="hidden xl:block sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
            <SystemFolderSidebar
              items={folderScopedItems}
              filters={systemFilters}
              onChange={setSystemFilters}
            />
          </aside>
        )}
      </div>

      {/* Mobile Bottom Sheet Drawers */}
      {mobileDrawer &&
        createPortal(
          <div
            className="admin-modal-overlay z-[1140]! items-end!"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileDrawer(null);
            }}
          >
            <div className="glass-card admin-modal-content max-w-[520px]! w-full rounded-t-3xl! max-h-[80vh] overflow-y-auto text-left!">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-glass-border">
                <h3 className="m-0 text-sm font-bold text-main">
                  {mobileDrawer === 'FOLDERS'
                    ? '내 커스텀 폴더'
                    : '시스템 폴더 필터'}
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileDrawer(null)}
                  className="p-1 text-dim hover:text-main bg-transparent border-none cursor-pointer"
                >
                  <CloseIcon size={18} />
                </button>
              </div>
              {mobileDrawer === 'FOLDERS' ? (
                <CustomFolderSidebar
                  folders={folders}
                  selected={selectedFolder}
                  totalCount={items.length}
                  uncategorizedCount={uncategorizedCount}
                  folderCounts={folderCounts}
                  onSelect={(sel) => {
                    setSelectedFolder(sel);
                    setMobileDrawer(null);
                  }}
                  onCreateFolder={handleCreateFolder}
                  onUpdateFolder={handleUpdateFolder}
                  onDeleteFolder={handleDeleteFolder}
                  onDropItemsToFolder={handleDropItemsToFolder}
                />
              ) : (
                <SystemFolderSidebar
                  items={folderScopedItems}
                  filters={systemFilters}
                  onChange={setSystemFilters}
                />
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* Single Item M:N Folder Assign Popover */}
      <FolderAssignPopover
        isOpen={Boolean(folderAssignTarget)}
        title={
          folderAssignTarget
            ? folderAssignTarget.alias ||
              getArchiveDefaultTitle(folderAssignTarget)
            : ''
        }
        folders={folders}
        selectedFolderIds={folderAssignTarget?.folderIds ?? []}
        onClose={() => setFolderAssignTarget(null)}
        onSave={async (fids) => {
          if (folderAssignTarget) {
            await handleSyncSingleItemFolders(folderAssignTarget, fids);
          }
        }}
        onCreateFolder={handleCreateFolder}
      />

      {/* Bulk Folder Assign Popover */}
      <FolderAssignPopover
        isOpen={bulkFolderAssignOpen}
        title={`선택한 ${selectedKeys.size}개 항목 일괄 추가`}
        folders={folders}
        selectedFolderIds={[]}
        onClose={() => setBulkFolderAssignOpen(false)}
        onSave={handleBulkAddToFolders}
        onCreateFolder={handleCreateFolder}
      />

      {/* Detail Analysis Modal (Lazy-loaded) */}
      {detailTarget &&
        createPortal(
          <div
            className="admin-modal-overlay z-[1150]! items-start! overflow-y-auto py-8!"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setDetailTarget(null);
                setDetailData(null);
              }
            }}
          >
            <div className="glass-card admin-modal-content max-w-[820px]! w-full text-left! relative">
              <div className="flex flex-col gap-2.5 pb-4 mb-4 border-b border-glass-border">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-surface border border-glass-border text-xs font-extrabold text-muted tabular-nums whitespace-nowrap shrink-0">
                      {detailTarget.episode}회
                    </span>
                    <ArchiveBadge
                      itemType={detailTarget.itemType}
                      isPremium={detailTarget.isPremium}
                    />
                    <h3 className="m-0 text-base sm:text-lg font-bold text-main truncate">
                      {detailTarget.alias ||
                        getArchiveDefaultTitle(detailTarget)}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailTarget(null);
                      setDetailData(null);
                    }}
                    aria-label="닫기"
                    className="p-1.5 rounded-lg text-dim hover:text-main hover:bg-surface-hover bg-transparent border-none cursor-pointer"
                  >
                    <CloseIcon size={18} />
                  </button>
                </div>

                {/* All Assigned Folders (Full N-depth Paths) */}
                {(() => {
                  const latestItem =
                    items.find((x) => x.itemKey === detailTarget.itemKey) ??
                    detailTarget;
                  const assigned = latestItem.folderIds
                    .map((fid) => folders.find((f) => f.id === fid))
                    .filter((f): f is ArchiveFolder => Boolean(f));
                  return (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {assigned.map((f) => {
                        const style = getFolderColorStyle(f.color);
                        return (
                          <span
                            key={f.id}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[0.7rem] font-semibold ${style.badgeClass}`}
                          >
                            <FolderIcon size={11} className="shrink-0" />
                            <span>{getFolderPathLabel(folders, f.id)}</span>
                          </span>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setFolderAssignTarget(latestItem)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-dashed border-glass-border hover:border-primary-cyan/50 text-[0.7rem] font-semibold text-muted hover:text-primary-cyan bg-transparent cursor-pointer transition-colors"
                      >
                        <FolderIcon size={11} />
                        <span>
                          {assigned.length > 0 ? '폴더 편집' : '폴더에 담기'}
                        </span>
                      </button>
                    </div>
                  );
                })()}

                {/* Linked Generation <-> Analysis List (1:N) */}
                {(() => {
                  const linkedList =
                    detailTarget.itemType === 'PERSONAL'
                      ? (linkedAlgosByKey.get(detailTarget.itemKey) ?? [])
                      : (linkedPersonalsByKey.get(detailTarget.itemKey) ?? []);
                  if (linkedList.length === 0) return null;
                  const isAlgoTarget = linkedList[0].itemType === 'ALGORITHM';
                  return (
                    <div
                      className={`flex flex-col gap-1.5 px-3 py-2 rounded-xl border text-xs ${
                        isAlgoTarget
                          ? 'bg-primary-cyan/8 border-primary-cyan/30 text-primary-cyan'
                          : 'bg-primary-purple/8 border-primary-purple/30 text-primary-purple'
                      }`}
                    >
                      <div className="inline-flex items-center gap-1.5 text-[0.7rem] font-extrabold">
                        <LinkIcon size={12} className="shrink-0" />
                        <span>
                          {isAlgoTarget
                            ? `원본 생성 (${linkedList.length})`
                            : `연결된 분석 (${linkedList.length})`}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        {linkedList.map((li) => (
                          <div
                            key={li.itemKey}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="truncate font-semibold">
                              {li.episode}회 ·{' '}
                              {li.alias || getArchiveDefaultTitle(li)}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleOpenDetail(li)}
                              className="px-2.5 py-0.5 rounded-lg bg-card border border-glass-border text-main hover:border-primary-cyan/50 text-[0.68rem] font-bold shrink-0 cursor-pointer"
                            >
                              상세 보기
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {detailLoading ? (
                <div className="py-14 text-center text-sm text-muted">
                  상세 분석 결과를 불러오는 중...
                </div>
              ) : detailData ? (
                <div className="flex flex-col gap-5">
                  {detailData.itemType === 'PERSONAL' ? (
                    <>
                      {detailData.isPremium &&
                        detailData.geometry &&
                        detailData.insight && (
                          <PremiumSlipAnalysisSection
                            gameLabel={`제 ${detailData.episode}회차`}
                            numbers={detailData.numbers}
                            geometry={detailData.geometry}
                            insight={detailData.insight}
                          />
                        )}
                      {detailData.analysis && (
                        <PersonalAnalysisCard
                          numbers={detailData.numbers}
                          analysis={detailData.analysis}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      {detailData.insight && (
                        <PremiumInsightCard
                          insight={detailData.insight}
                          algorithmName={
                            detailData.algorithmName || detailData.algorithm
                          }
                        />
                      )}
                      {detailData.analysis && (
                        <LottoAnalysisCard
                          numbers={detailData.numbers}
                          analysis={detailData.analysis}
                          title="알고리즘 예측 번호 심층 분석"
                        />
                      )}
                    </>
                  )}
                </div>
              ) : null}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default History;
