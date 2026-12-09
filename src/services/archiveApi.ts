import { authFetch } from '../context/AuthContext';
import { API_BASE_URL } from '../utils';
import type {
  ArchiveFolder,
  ArchiveFolderColor,
  ArchiveItemDetail,
  ArchiveItemType,
  ArchiveResponse,
} from '../types/archive';

async function unwrap<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      json?.message || json?.error || '요청 처리 중 오류가 발생했습니다.';
    const err = new Error(
      Array.isArray(msg) ? msg.join(', ') : msg,
    ) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = json?.code;
    throw err;
  }
  return (json?.data ?? json) as T;
}

export async function fetchArchive(): Promise<ArchiveResponse> {
  const res = await authFetch(`${API_BASE_URL}/archive`);
  return unwrap<ArchiveResponse>(res);
}

export async function fetchArchiveItemDetail(
  itemType: ArchiveItemType,
  id: number,
): Promise<ArchiveItemDetail> {
  const res = await authFetch(
    `${API_BASE_URL}/archive/items/${itemType}/${id}/detail`,
  );
  return unwrap<ArchiveItemDetail>(res);
}

export async function createArchiveFolder(
  name: string,
  color: ArchiveFolderColor = 'cyan',
  parentId: number | null = null,
): Promise<ArchiveFolder> {
  const res = await authFetch(`${API_BASE_URL}/archive/folders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, color, parentId }),
  });
  return unwrap<ArchiveFolder>(res);
}

export async function updateArchiveFolder(
  folderId: number,
  patch: {
    name?: string;
    color?: ArchiveFolderColor;
    sortOrder?: number;
    parentId?: number | null;
  },
): Promise<ArchiveFolder> {
  const res = await authFetch(`${API_BASE_URL}/archive/folders/${folderId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  return unwrap<ArchiveFolder>(res);
}

export async function deleteArchiveFolder(folderId: number): Promise<void> {
  const res = await authFetch(`${API_BASE_URL}/archive/folders/${folderId}`, {
    method: 'DELETE',
  });
  await unwrap(res);
}

export async function syncItemFolders(
  itemType: ArchiveItemType,
  itemId: number,
  folderIds: number[],
): Promise<{ folderIds: number[] }> {
  const res = await authFetch(`${API_BASE_URL}/archive/items/folders`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemType, itemId, folderIds }),
  });
  return unwrap<{ folderIds: number[] }>(res);
}

export async function addItemsToFolder(
  folderId: number,
  items: Array<{ itemType: ArchiveItemType; itemId: number }>,
): Promise<{ addedCount: number }> {
  const res = await authFetch(
    `${API_BASE_URL}/archive/folders/${folderId}/items`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    },
  );
  return unwrap<{ addedCount: number }>(res);
}

export async function updateItemAlias(
  itemType: ArchiveItemType,
  itemId: number,
  alias: string | null,
): Promise<{ alias: string | null }> {
  const res = await authFetch(`${API_BASE_URL}/archive/items/alias`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemType, itemId, alias }),
  });
  return unwrap<{ alias: string | null }>(res);
}

export async function deletePersonalArchiveItem(itemId: number): Promise<void> {
  const res = await authFetch(
    `${API_BASE_URL}/archive/items/PERSONAL/${itemId}`,
    {
      method: 'DELETE',
    },
  );
  await unwrap(res);
}

export async function importScannedGamesToArchive(payload: {
  episode: number | null;
  games: number[][];
  folderId?: number | null;
}): Promise<{
  savedCount: number;
  skippedDuplicates: number;
  episode: number;
}> {
  const res = await authFetch(`${API_BASE_URL}/archive/import-scanned`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return unwrap<{
    savedCount: number;
    skippedDuplicates: number;
    episode: number;
  }>(res);
}
