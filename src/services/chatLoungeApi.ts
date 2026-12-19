import { authFetch } from '../context/AuthContext';
import { API_BASE_URL } from '../utils';
import type {
  AdminChatArchiveDetail,
  AdminChatArchiveItem,
  AdminChatLoungeConfig,
  AdminChatOverview,
  AdminChatReportItem,
  AdminChatSanctionItem,
  ChatAiSummaryItem,
  ChatDashboardWidgetData,
  ChatMessagesPage,
  ChatReportReason,
  ChatRoomItem,
  GlobalBriefingItem,
  GlobalBriefingListResponse,
  StructuredAiSummaryContent,
  UserChatSanction,
} from '../types/chatLounge';

async function unwrap<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      json?.message || json?.error || '요청 처리 중 오류가 발생했습니다.';
    const err = new Error(
      Array.isArray(msg) ? msg.join(', ') : String(msg),
    ) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  if (json && typeof json === 'object' && 'data' in json) {
    return (json as { data: T }).data;
  }
  return json as T;
}

function getAdminHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  const mk =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('mk') || localStorage.getItem('mk')
      : null;
  if (mk && !headers.has('x-master-key')) {
    headers.set('x-master-key', mk);
  }
  return headers;
}

async function adminFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const headers = getAdminHeaders(options.headers);
  return fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
}

// =============================================================================
// Public & Authenticated User Endpoints (/chat/*)
// =============================================================================

export async function fetchChatRooms(): Promise<ChatRoomItem[]> {
  const res = await fetch(`${API_BASE_URL}/chat/rooms`, { cache: 'no-store' });
  const data = await unwrap<ChatRoomItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function fetchChatDashboardWidget(): Promise<ChatDashboardWidgetData> {
  const res = await fetch(`${API_BASE_URL}/chat/dashboard-widget`, {
    cache: 'no-store',
  });
  return unwrap<ChatDashboardWidgetData>(res);
}

export async function fetchRoomMessages(
  roomId: string,
  cursor?: string,
  limit = 50,
): Promise<ChatMessagesPage> {
  const params = new URLSearchParams();
  if (cursor) params.set('cursor', cursor);
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  const res = await fetch(
    `${API_BASE_URL}/chat/rooms/${encodeURIComponent(roomId)}/messages${query ? `?${query}` : ''}`,
    { cache: 'no-store' },
  );
  return unwrap<ChatMessagesPage>(res);
}

export async function reportChatMessage(
  messageId: string,
  payload: { reason: ChatReportReason; detail?: string },
): Promise<unknown> {
  const res = await authFetch(
    `${API_BASE_URL}/chat/messages/${encodeURIComponent(messageId)}/report`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  return unwrap(res);
}

export async function fetchRoomSummaries(
  roomId: string,
  limit = 14,
): Promise<ChatAiSummaryItem[]> {
  const res = await fetch(
    `${API_BASE_URL}/chat/rooms/${encodeURIComponent(roomId)}/summaries?limit=${limit}`,
    { cache: 'no-store' },
  );
  const data = await unwrap<ChatAiSummaryItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function fetchLatestGlobalBriefing(): Promise<GlobalBriefingItem | null> {
  const res = await fetch(`${API_BASE_URL}/chat/briefings/latest`, {
    cache: 'no-store',
  });
  return unwrap<GlobalBriefingItem | null>(res);
}

export async function fetchGlobalBriefingByRound(
  round: number,
): Promise<GlobalBriefingItem | null> {
  const res = await fetch(
    `${API_BASE_URL}/chat/briefings/round/${encodeURIComponent(String(round))}`,
    { cache: 'no-store' },
  );
  return unwrap<GlobalBriefingItem | null>(res);
}

export async function fetchGlobalBriefings(
  page = 1,
  limit = 10,
): Promise<GlobalBriefingListResponse> {
  const res = await fetch(
    `${API_BASE_URL}/chat/briefings?page=${page}&limit=${limit}`,
    { cache: 'no-store' },
  );
  return unwrap<GlobalBriefingListResponse>(res);
}

export async function fetchMyChatSanction(): Promise<UserChatSanction | null> {
  const res = await authFetch(`${API_BASE_URL}/chat/my-sanction`, {
    cache: 'no-store',
  });
  return unwrap<UserChatSanction | null>(res);
}

// =============================================================================
// Admin Endpoints (/manager/chat/*)
// =============================================================================

export async function fetchAdminChatOverview(): Promise<AdminChatOverview> {
  const res = await adminFetch('/manager/chat/overview', { cache: 'no-store' });
  return unwrap<AdminChatOverview>(res);
}

export async function fetchAdminChatRooms(): Promise<ChatRoomItem[]> {
  const res = await adminFetch('/manager/chat/rooms', { cache: 'no-store' });
  const data = await unwrap<ChatRoomItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function createAdminChatRoom(payload: {
  slug: string;
  title: string;
  description: string;
  topicTag: string;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<ChatRoomItem> {
  const res = await adminFetch('/manager/chat/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return unwrap<ChatRoomItem>(res);
}

export async function updateAdminChatRoom(
  roomId: string,
  payload: {
    title?: string;
    description?: string;
    topicTag?: string;
    isActive?: boolean;
    sortOrder?: number;
  },
): Promise<ChatRoomItem> {
  const res = await adminFetch(
    `/manager/chat/rooms/${encodeURIComponent(roomId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  return unwrap<ChatRoomItem>(res);
}

export async function deleteAdminChatRoom(roomId: string): Promise<unknown> {
  const res = await adminFetch(
    `/manager/chat/rooms/${encodeURIComponent(roomId)}`,
    { method: 'DELETE' },
  );
  return unwrap(res);
}

export async function fetchAdminChatReports(
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED' | 'ALL' = 'PENDING',
): Promise<AdminChatReportItem[]> {
  const res = await adminFetch(
    `/manager/chat/reports?status=${encodeURIComponent(status)}`,
    { cache: 'no-store' },
  );
  const data = await unwrap<AdminChatReportItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function resolveAdminChatReport(
  reportId: string,
  payload: {
    status: 'RESOLVED' | 'DISMISSED';
    action?: 'NONE' | 'BLIND' | 'DELETE';
    sanctionType?: 'MUTE' | 'BAN';
    sanctionHours?: number;
    sanctionReason?: string;
  },
): Promise<{ report: AdminChatReportItem; sanction: unknown }> {
  const res = await adminFetch(
    `/manager/chat/reports/${encodeURIComponent(reportId)}/resolve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  return unwrap<{ report: AdminChatReportItem; sanction: unknown }>(res);
}

export async function fetchAdminChatSanctions(
  activeOnly = true,
): Promise<AdminChatSanctionItem[]> {
  const res = await adminFetch(
    `/manager/chat/sanctions?activeOnly=${activeOnly ? 'true' : 'false'}`,
    { cache: 'no-store' },
  );
  const data = await unwrap<AdminChatSanctionItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function revokeAdminChatSanction(
  id: string,
): Promise<{ revoked: boolean; autoAnsweredInquiriesCount?: number }> {
  const res = await adminFetch(
    `/manager/chat/sanctions/${encodeURIComponent(id)}/revoke`,
    { method: 'POST' },
  );
  return unwrap<{ revoked: boolean; autoAnsweredInquiriesCount?: number }>(res);
}

export async function fetchAdminChatConfig(): Promise<AdminChatLoungeConfig> {
  const res = await adminFetch('/manager/chat/config', { cache: 'no-store' });
  return unwrap<AdminChatLoungeConfig>(res);
}

export async function updateAdminChatConfig(
  payload: Partial<Omit<AdminChatLoungeConfig, 'id' | 'updatedAt'>>,
): Promise<AdminChatLoungeConfig> {
  const res = await adminFetch('/manager/chat/config', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return unwrap<AdminChatLoungeConfig>(res);
}

export interface FailedDailySummaryRoom {
  roomId: string;
  roomTitle: string;
  roomSlug: string;
  error: string;
}

export type DailySummaryJobStatus = 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface DailySummaryJobState {
  jobId: string;
  summaryDate: string;
  roomId: string | null;
  round: number | null;
  status: DailySummaryJobStatus;
  totalRooms: number;
  completedRooms: number;
  processedRooms: number;
  skippedRooms: number;
  summaryIds: string[];
  failedRooms: FailedDailySummaryRoom[];
  error?: string;
  startedAt: string;
  updatedAt: string;
  finishedAt?: string;
}

export interface TriggerDailySummaryJobResponse extends DailySummaryJobState {
  alreadyRunning: boolean;
}

export async function triggerAdminDailySummary(options?: {
  roomId?: string;
  targetDate?: string;
}): Promise<TriggerDailySummaryJobResponse> {
  const body: Record<string, string> = {};
  if (options?.roomId) body.roomId = options.roomId;
  if (options?.targetDate) body.targetDate = options.targetDate;

  const res = await adminFetch('/manager/chat/ai/trigger-daily', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return unwrap<TriggerDailySummaryJobResponse>(res);
}

export async function fetchAdminDailySummaryJob(
  jobId: string,
): Promise<DailySummaryJobState> {
  const res = await adminFetch(
    `/manager/chat/ai/jobs/${encodeURIComponent(jobId)}`,
    { cache: 'no-store' },
  );
  return unwrap<DailySummaryJobState>(res);
}

export async function fetchLatestAdminDailySummaryJob(): Promise<DailySummaryJobState | null> {
  const res = await adminFetch('/manager/chat/ai/jobs/latest', {
    cache: 'no-store',
  });
  return unwrap<DailySummaryJobState | null>(res);
}

export async function triggerAdminWeeklyBriefing(
  round?: number,
): Promise<ChatAiSummaryItem | null> {
  const res = await adminFetch('/manager/chat/ai/trigger-weekly', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(round !== undefined ? { round } : {}),
  });
  return unwrap<ChatAiSummaryItem | null>(res);
}

export async function fetchAdminChatSummaries(
  scope: 'ALL' | 'ROOM_DAILY' | 'GLOBAL_PRE_DRAW' = 'ALL',
  limit = 20,
): Promise<ChatAiSummaryItem[]> {
  const res = await adminFetch(
    `/manager/chat/summaries?scope=${encodeURIComponent(scope)}&limit=${limit}`,
    { cache: 'no-store' },
  );
  const data = await unwrap<ChatAiSummaryItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function updateAdminChatSummary(
  summaryId: string,
  payload: {
    title?: string;
    isPublished?: boolean;
    content?: StructuredAiSummaryContent;
  },
): Promise<ChatAiSummaryItem> {
  const res = await adminFetch(
    `/manager/chat/summaries/${encodeURIComponent(summaryId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  return unwrap<ChatAiSummaryItem>(res);
}

export async function runAdminChatPurge(): Promise<{
  deletedCount: number;
  cutoffDate: string;
}> {
  const res = await adminFetch('/manager/chat/purge/run', { method: 'POST' });
  return unwrap<{ deletedCount: number; cutoffDate: string }>(res);
}

export async function fetchAdminChatArchives(): Promise<
  AdminChatArchiveItem[]
> {
  const res = await adminFetch('/manager/chat/archives', { cache: 'no-store' });
  const data = await unwrap<AdminChatArchiveItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function createAdminChatArchive(
  roomId: string,
  round?: number,
): Promise<AdminChatArchiveItem> {
  const res = await adminFetch(
    `/manager/chat/rooms/${encodeURIComponent(roomId)}/archive`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(round !== undefined ? { round } : {}),
    },
  );
  return unwrap<AdminChatArchiveItem>(res);
}

export async function fetchAdminChatArchiveDetail(
  archiveId: string,
): Promise<AdminChatArchiveDetail> {
  const res = await adminFetch(
    `/manager/chat/archives/${encodeURIComponent(archiveId)}`,
    { cache: 'no-store' },
  );
  return unwrap<AdminChatArchiveDetail>(res);
}

export async function deleteAdminChatArchive(
  archiveId: string,
): Promise<unknown> {
  const res = await adminFetch(
    `/manager/chat/archives/${encodeURIComponent(archiveId)}`,
    { method: 'DELETE' },
  );
  return unwrap(res);
}
