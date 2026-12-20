export interface MentionedNumberStat {
  number: number;
  uniqueUsers: number;
}

export interface UserChatSanction {
  id: string;
  type: 'MUTE' | 'BAN';
  reason: string;
  targetMessageContent?: string | null;
  targetMessageContents?: string[];
  expiresAt: string | null;
  createdAt: string;
}

export interface AdminChatSanctionItem {
  id: string;
  userId: string;
  type: 'MUTE' | 'BAN';
  reason: string;
  expiresAt: string | null;
  createdBy: string | null;
  createdAt: string;
  isActive: boolean;
  nickname: string | null;
  email: string | null;
}

export interface StructuredAiSummaryContent {
  headline: string;
  keyPoints: string[];
  sentimentNote: string;
  disclaimer: string;
}

export interface ChatRoomItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  topicTag: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  onlineCount: number;
  latestMessageAt: string | null;
  messageCountToday: number;
}

export interface ChatMessageAuthor {
  nickname: string | null;
  avatarUrl: string | null;
  subscriptionPlan: string | null;
  equippedBadgeKey?: string | null;
}

export interface LottoShareMetadata {
  numbers: number[];
  label?: string;
}

export interface AiDailySummaryMetadata {
  summaryId?: string;
  title?: string;
  content?: StructuredAiSummaryContent;
  mentionedNumbers?: MentionedNumberStat[];
}

export type ChatSenderType = 'USER' | 'AI_MODERATOR' | 'SYSTEM' | string;
export type ChatMessageType =
  | 'TEXT'
  | 'LOTTO_SHARE'
  | 'AI_DAILY_SUMMARY'
  | string;

export interface ChatMessageItem {
  id: string;
  roomId: string;
  userId: string | null;
  senderType: ChatSenderType;
  messageType: ChatMessageType;
  content: string;
  metadata:
    | LottoShareMetadata
    | AiDailySummaryMetadata
    | Record<string, unknown>
    | null;
  round: number | null;
  isBlinded: boolean;
  createdAt: string;
  author: ChatMessageAuthor | null;
  authorSanctioned?: boolean;
}

export interface ChatMessagesPage {
  messages: ChatMessageItem[];
  nextCursor: string | null;
}

export type ChatReportReason =
  | 'SPAM'
  | 'ABUSE'
  | 'ILLEGAL_TIPSTER'
  | 'PRIVACY'
  | 'OTHER';

export type ChatSummaryScope = 'ROOM_DAILY' | 'GLOBAL_PRE_DRAW' | string;

export interface ChatAiSummaryItem {
  id: string;
  scope: ChatSummaryScope;
  roomId: string | null;
  round: number;
  summaryDate: string;
  title: string;
  content: StructuredAiSummaryContent;
  mentionedNumbers: MentionedNumberStat[];
  sourceMessageCount: number;
  modelName: string;
  promptTokens: number;
  completionTokens: number;
  isPublished: boolean;
  createdAt: string;
  room?: {
    id: string;
    title: string;
    slug: string;
  } | null;
}

export interface RetrospectiveComparison {
  winningNumbers: number[];
  bonusNumber: number;
  matchedMentionedNumbers: number[];
}

export interface GlobalBriefingItem extends ChatAiSummaryItem {
  retrospectiveComparison?: RetrospectiveComparison | null;
}

export interface GlobalBriefingListResponse {
  items: GlobalBriefingItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ChatDashboardWidgetBriefing {
  id: string;
  scope: ChatSummaryScope;
  roomId: string | null;
  round: number;
  summaryDate: string;
  title: string;
  headline: string;
  mentionedNumbers: MentionedNumberStat[];
  createdAt: string;
}

export interface ChatDashboardWidgetData {
  topRooms: ChatRoomItem[];
  latestBriefing: ChatDashboardWidgetBriefing | null;
  totalOnlineCount: number;
}

export interface AdminChatStorageStats {
  totalMessages: number;
  estimatedMessageBytes: number;
  totalArchives: number;
  totalArchiveBytes: number;
  totalSummaries: number;
}

export interface AdminChatOverview {
  totalOnlineCount: number;
  activeRoomsCount: number;
  totalRoomsCount: number;
  todayMessagesCount: number;
  pendingReportsCount: number;
  latestWeeklyBriefing: ChatAiSummaryItem | null;
  latestDailySummaryAt: string | null;
  storageStats: AdminChatStorageStats;
}

export type ChatReportStatus = 'PENDING' | 'RESOLVED' | 'DISMISSED' | string;

export interface ChatReportContextMessage {
  id: string;
  userId: string | null;
  senderType: string;
  messageType: string;
  content: string;
  metadata: unknown;
  createdAt: string;
  isTarget: boolean;
}

export interface AdminChatReportItem {
  id: string;
  messageId: string | null;
  roomId: string;
  reporterId: string;
  reportedUserId: string | null;
  reason: ChatReportReason;
  detail: string | null;
  status: ChatReportStatus;
  contextSnapshot: ChatReportContextMessage[] | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  room?: {
    id: string;
    title: string;
    slug: string;
  } | null;
  reporterNickname: string | null;
  reportedUserNickname: string | null;
  reportedUserSanctionHistory?: Array<{
    id: string;
    type: 'MUTE' | 'BAN';
    reason: string;
    expiresAt: string | null;
    createdAt: string;
    isActive: boolean;
  }>;
}

export interface AdminChatLoungeConfig {
  id: number;
  geminiModel: string;
  thinkingLevel: string;
  dailySummaryCron: string;
  weeklyBriefingCron: string;
  minSummaryMessages: number;
  messageRetentionDays: number;
  bannedKeywordsJson: string[];
  systemPromptOverride: string | null;
  updatedAt?: string;
}

export interface AdminChatArchiveItem {
  id: string;
  roomId: string;
  roomTitle: string;
  topicTag: string;
  round: number | null;
  messageCount: number;
  byteSize: number;
  createdBy: string;
  createdAt: string;
}

export interface AdminChatArchiveDetail extends AdminChatArchiveItem {
  messages: Array<{
    id: string;
    userId: string | null;
    senderType: string;
    messageType: string;
    content: string;
    metadata: unknown;
    round: number | null;
    isBlinded: boolean;
    createdAt: string;
  }>;
  summaries: unknown;
}
