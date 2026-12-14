export type ArchiveItemType = 'ALGORITHM' | 'PERSONAL';

export type ArchiveFolderColor =
  | 'cyan'
  | 'purple'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'slate';

export const ARCHIVE_FOLDER_COLORS: {
  id: ArchiveFolderColor;
  label: string;
  dotClass: string;
  textClass: string;
  badgeClass: string;
  ringClass: string;
}[] = [
  {
    id: 'cyan',
    label: '시안',
    dotClass: 'bg-cyan-400',
    textClass: 'text-cyan-600 dark:text-cyan-400',
    badgeClass:
      'bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 border-cyan-500/25',
    ringClass: 'ring-cyan-400',
  },
  {
    id: 'purple',
    label: '퍼플',
    dotClass: 'bg-purple-400',
    textClass: 'text-purple-600 dark:text-purple-400',
    badgeClass:
      'bg-purple-500/12 text-purple-600 dark:text-purple-300 border-purple-500/25',
    ringClass: 'ring-purple-400',
  },
  {
    id: 'emerald',
    label: '에메랄드',
    dotClass: 'bg-emerald-400',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    badgeClass:
      'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
    ringClass: 'ring-emerald-400',
  },
  {
    id: 'amber',
    label: '앰버',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-600 dark:text-amber-400',
    badgeClass:
      'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/25',
    ringClass: 'ring-amber-400',
  },
  {
    id: 'rose',
    label: '로즈',
    dotClass: 'bg-rose-400',
    textClass: 'text-rose-600 dark:text-rose-400',
    badgeClass:
      'bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25',
    ringClass: 'ring-rose-400',
  },
  {
    id: 'slate',
    label: '슬레이트',
    dotClass: 'bg-slate-400',
    textClass: 'text-slate-600 dark:text-slate-300',
    badgeClass:
      'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/25',
    ringClass: 'ring-slate-400',
  },
];

export function getFolderColorStyle(color: string) {
  return (
    ARCHIVE_FOLDER_COLORS.find((c) => c.id === color) ??
    ARCHIVE_FOLDER_COLORS[0]
  );
}

export interface ArchiveMatchResult {
  winningNumbers: number[];
  matchedNumbers: number[];
  matchCount: number;
  bonusMatch: boolean;
  rank: number;
}

export interface ArchiveFolder {
  id: number;
  parentId: number | null;
  name: string;
  color: ArchiveFolderColor | string;
  sortOrder: number;
  createdAt: string;
}

export interface ArchiveFolderNode {
  folder: ArchiveFolder;
  depth: number;
  children: ArchiveFolderNode[];
}

export function buildFolderTree(folders: ArchiveFolder[]): ArchiveFolderNode[] {
  const byParent = new Map<number | null, ArchiveFolder[]>();
  const validIds = new Set(folders.map((f) => f.id));

  for (const f of folders) {
    const pid =
      f.parentId !== null && validIds.has(f.parentId) ? f.parentId : null;
    const list = byParent.get(pid) ?? [];
    list.push(f);
    byParent.set(pid, list);
  }

  const sortList = (arr: ArchiveFolder[]) =>
    [...arr].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

  const visited = new Set<number>();
  const build = (
    parentId: number | null,
    depth: number,
  ): ArchiveFolderNode[] => {
    const children = sortList(byParent.get(parentId) ?? []);
    const nodes: ArchiveFolderNode[] = [];
    for (const folder of children) {
      if (visited.has(folder.id)) continue;
      visited.add(folder.id);
      nodes.push({
        folder,
        depth,
        children: build(folder.id, depth + 1),
      });
    }
    return nodes;
  };

  return build(null, 0);
}

export function flattenFolderTree(
  folders: ArchiveFolder[],
): Array<{ folder: ArchiveFolder; depth: number; pathLabel: string }> {
  const result: Array<{
    folder: ArchiveFolder;
    depth: number;
    pathLabel: string;
  }> = [];
  const walk = (nodes: ArchiveFolderNode[], prefix: string) => {
    for (const node of nodes) {
      const pathLabel = prefix
        ? `${prefix} / ${node.folder.name}`
        : node.folder.name;
      result.push({ folder: node.folder, depth: node.depth, pathLabel });
      walk(node.children, pathLabel);
    }
  };
  walk(buildFolderTree(folders), '');
  return result;
}

export function getFolderPathLabel(
  folders: ArchiveFolder[],
  folderId: number,
): string {
  const map = new Map(folders.map((f) => [f.id, f]));
  const parts: string[] = [];
  const visited = new Set<number>();
  let curr: number | null = folderId;
  while (curr !== null && !visited.has(curr)) {
    visited.add(curr);
    const f = map.get(curr);
    if (!f) break;
    parts.unshift(f.name);
    curr = f.parentId;
  }
  return parts.join(' / ');
}

export function getDescendantFolderIds(
  folders: ArchiveFolder[],
  rootId: number,
): Set<number> {
  const childrenMap = new Map<number, number[]>();
  for (const f of folders) {
    if (f.parentId !== null) {
      const list = childrenMap.get(f.parentId) ?? [];
      list.push(f.id);
      childrenMap.set(f.parentId, list);
    }
  }
  const result = new Set<number>([rootId]);
  const stack = [rootId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    for (const childId of childrenMap.get(curr) ?? []) {
      if (!result.has(childId)) {
        result.add(childId);
        stack.push(childId);
      }
    }
  }
  return result;
}

export interface ArchiveItemSummary {
  itemKey: string;
  itemType: ArchiveItemType;
  id: number;
  episode: number;
  year: number;
  numbers: number[];
  alias: string | null;
  algorithm: {
    type: string;
    name: string;
    tier: string;
  } | null;
  isPremium: boolean;
  isUltraPremium?: boolean;
  isScanned?: boolean;
  matchResult: ArchiveMatchResult | null;
  folderIds: number[];
  createdAt: string;
}

export interface ArchiveResponse {
  currentEpisode: number;
  folders: ArchiveFolder[];
  items: ArchiveItemSummary[];
}

export interface ArchiveItemDetail {
  itemType: ArchiveItemType;
  id: number;
  episode: number;
  numbers: number[];
  alias: string | null;
  algorithm?: string;
  algorithmName?: string;
  isPremium?: boolean;
  isUltraPremium?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  insight?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ultraAnalysis?: any;
  matchResult: ArchiveMatchResult | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  analysis: any;
}

export function isArchiveItemUltraPremium(
  item?: Pick<
    ArchiveItemSummary,
    'itemType' | 'algorithm' | 'isUltraPremium'
  > | null,
): boolean {
  if (!item) return false;
  if (item.isUltraPremium) return true;
  if (item.itemType !== 'ALGORITHM' || !item.algorithm) return false;
  return (
    item.algorithm.tier === 'ULTRA_PREMIUM' ||
    item.algorithm.type.endsWith('_ULTRA_PREMIUM')
  );
}

export function getArchiveDefaultTitle(item: ArchiveItemSummary): string {
  if (item.itemType === 'ALGORITHM') {
    const rawName = item.algorithm?.name ?? '알고리즘 추첨';
    return rawName.replace(/\s*\(?\s*PREMIUM\s*\)?/gi, '').trim() || rawName;
  }
  if (item.isScanned) {
    return 'QR 스캔 용지';
  }
  return item.isPremium ? '프리미엄 분석' : '내 번호 분석';
}

export function normalizeComboKey(numbers: number[]): string {
  return [...numbers]
    .slice(0, 6)
    .sort((a, b) => a - b)
    .join(',');
}

export function getItemRankKey(item: ArchiveItemSummary): string {
  if (!item.matchResult) return 'PENDING';
  if (item.matchResult.rank >= 1 && item.matchResult.rank <= 5) {
    return String(item.matchResult.rank);
  }
  return 'NONE';
}

export function getItemAlgorithmKey(item: ArchiveItemSummary): {
  key: string;
  label: string;
  isPremium: boolean;
} {
  if (item.itemType === 'ALGORITHM') {
    const rawName = item.algorithm?.name ?? '알고리즘 추첨';
    const cleanName = rawName.replace(/\s*\(?\s*PREMIUM\s*\)?/gi, '').trim();
    return {
      key: item.algorithm?.type ?? 'UNKNOWN_ALGO',
      label: cleanName || rawName,
      isPremium: item.isPremium,
    };
  }
  return item.isPremium
    ? { key: 'PERSONAL_PREMIUM', label: '내 번호 분석', isPremium: true }
    : { key: 'PERSONAL_NORMAL', label: '내 번호 분석', isPremium: false };
}
