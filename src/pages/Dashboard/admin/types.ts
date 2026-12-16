export const ALLOWED_ADMIN_TABS = [
  'overview',
  'users',
  'inquiries',
  'NICKNAME_REPORTS',
  'BANNED_WORDS',
  'AI_POSTS',
  'CHAT_LOUNGE',
  'YOUTUBE_SHORTS',
  'notices',
  'HON_EVENTS',
  'algo',
  'system',
  'traffic',
  'AD_SLOTS',
  'POLICIES',
] as const;

export type AdminTab = (typeof ALLOWED_ADMIN_TABS)[number];

export interface AdminMenuItem {
  id: AdminTab;
  label: string;
  shortLabel?: string;
  badgeKey?: 'inquiries' | 'reports';
}

export interface AdminMenuGroup {
  title: string;
  items: AdminMenuItem[];
}

export const ADMIN_MENU_GROUPS: AdminMenuGroup[] = [
  {
    title: '대시보드',
    items: [{ id: 'overview', label: '운영 개요' }],
  },
  {
    title: '사용자 · CS',
    items: [
      { id: 'users', label: '전체 사용자 관리' },
      { id: 'inquiries', label: '1:1 문의 / 환불', badgeKey: 'inquiries' },
      { id: 'NICKNAME_REPORTS', label: '닉네임 신고', badgeKey: 'reports' },
      { id: 'BANNED_WORDS', label: '금칙어 관리' },
    ],
  },
  {
    title: '콘텐츠 · 이벤트',
    items: [
      { id: 'AI_POSTS', label: 'AI 게시글' },
      { id: 'CHAT_LOUNGE', label: '💬 로또 토론방' },
      { id: 'YOUTUBE_SHORTS', label: '유튜브 숏츠' },
      { id: 'notices', label: '공지사항' },
      { id: 'HON_EVENTS', label: 'HON 이벤트' },
    ],
  },
  {
    title: '알고리즘 · 데이터',
    items: [
      { id: 'algo', label: '알고리즘 설정' },
      { id: 'system', label: '배치 · 시스템' },
    ],
  },
  {
    title: '트래픽 · 사이트 운영',
    items: [
      { id: 'traffic', label: '트래픽 · 운영 제어' },
      { id: 'AD_SLOTS', label: '광고 슬롯 관리' },
      { id: 'POLICIES', label: '약관 · 정책 관리' },
    ],
  },
];

export interface AdminOverviewData {
  kpis: {
    totalUsers: number;
    todayNewUsers: number;
    deletedUsers: number;
    activeSubscribers: number;
    activeBlocks: number;
    predictions24h: number;
    algoPredictions24h: number;
    personalPredictions24h: number;
  };
  pendingQueue: {
    inquiries: number;
    postReports: number;
    nicknameReports: number;
    total: number;
  };
  dailyTrend: Array<{
    date: string;
    newUsers: number;
    predictions: number;
  }>;
  realtime: {
    connectedSockets: number;
    authenticatedSockets: number;
    uptimeSeconds: number;
    memoryRssMb: number;
    memoryHeapUsedMb: number;
  };
}

export interface AdminUserRow {
  id: string;
  ip: string | null;
  email: string | null;
  nickname: string | null;
  provider: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  isBlocked: boolean;
  blockExpiresAt: string | null;
  blockDescription: string | null;
  freeBalance: number;
  paidBalance: number;
  honCount: number;
  isSubscriptionActive: boolean;
  subscriptionPlan: string | null;
  subscriptionStatus: string | null;
  subscriptionEndsAt: string | null;
  algoPredictionCount: number;
  personalPredictionCount: number;
  totalPredictionCount: number;
  postCount: number;
  commentCount: number;
  inquiryCount: number;
}

export interface AdminUserSummary {
  profile: {
    id: string;
    ip: string | null;
    email: string | null;
    nickname: string | null;
    provider: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
  };
  serviceUsage: {
    algorithmPredictionCount: number;
    personalPredictionCount: number;
    totalPredictionCount: number;
    recentAlgorithmPredictions: Array<{
      id: number;
      episode: number;
      algorithmType: string;
      numbers: string;
      chargedHon: number;
      createdAt: string;
    }>;
    recentPersonalPredictions: Array<{
      id: number;
      episode: number;
      numbers: number[];
      createdAt: string;
    }>;
  };
  billing: {
    hon: { freeBalance: number; paidBalance: number; balance: number };
    subscription: {
      plan: string;
      status: string;
      startsAt: string;
      endsAt: string;
      nextPaymentAt: string;
      isActive: boolean;
    } | null;
    totalPaidAmount: number;
    paidCount: number;
    recentPayments: Array<{
      paymentId: string;
      amount: number;
      orderName: string;
      status: string;
      createdAt: string;
    }>;
    recentHonEvents: Array<{
      id: number;
      type: string;
      amount: number;
      balance: number;
      description: string | null;
      createdAt: string;
    }>;
  };
  community: {
    postCount: number;
    commentCount: number;
    postLikeCount: number;
    inquiryCount: number;
    postReportCount: number;
    commentReportCount: number;
    nicknameReportCount: number;
    recentInquiries: Array<{
      id: number;
      title: string;
      type: string;
      status: string;
      refundStatus: string;
      createdAt: string;
    }>;
  };
  security: {
    ip: string | null;
    isBlocked: boolean;
    blockDetail: {
      description: string | null;
      period: number | null;
      expiresAt: string | null;
      createdAt: string;
    } | null;
    isDeleted: boolean;
    deletedAt: string | null;
    loginFailLogs: Array<{
      id: number;
      ip: string;
      email: string;
      failCount: number;
      lockedUntil: string | null;
      updatedAt: string;
    }>;
  };
}

export interface TrafficMetricsData {
  range: '1h' | '6h' | '24h';
  summary: {
    currentRpm: number;
    peakRpm: number;
    totalRequests: number;
    avgLatencyMs: number;
    errorRate: number;
  };
  series: Array<{
    timestamp: string;
    rpm: number;
    avgLatencyMs: number;
    maxLatencyMs: number;
    s2xx: number;
    s4xx: number;
    s5xx: number;
    errorRate: number;
  }>;
  resources: {
    cpuCount: number;
    loadAvg1m: number;
    loadAvg5m: number;
    totalMemMb: number;
    freeMemMb: number;
    processRssMb: number;
    processHeapUsedMb: number;
    processHeapTotalMb: number;
    uptimeSeconds: number;
    connectedSockets: number;
    authenticatedSockets: number;
  };
}

export interface SystemHealthData {
  status: 'HEALTHY' | 'DEGRADED';
  checkedAt: string;
  database: { status: 'UP' | 'DOWN'; latencyMs: number; error: string | null };
  redis: {
    status: 'UP' | 'DOWN';
    latencyMs: number;
    usedMemory: string;
    error: string | null;
  };
  socket: {
    status: 'UP';
    connectedSockets: number;
    authenticatedSockets: number;
  };
  runtime: { nodeVersion: string; env: string; uptimeSeconds: number };
}

export interface SchedulerJobItem {
  name: string;
  cronTime: string;
  running: boolean;
  nextDate: string | null;
  lastDate: string | null;
}

export interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  endsAt: string | null;
}

export interface RateLimitOverride {
  pathPrefix: string;
  windowSec: number;
  maxRequests: number;
}

export interface RateLimitConfig {
  enabled: boolean;
  windowSec: number;
  maxRequests: number;
  adminMaxRequests: number;
  routeOverrides: RateLimitOverride[];
}

export interface BlockedIpEntry {
  id: number;
  ip: string;
  reason: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface RevokeEventPaymentsResult {
  revokedSubscriptions: number;
  revokedUsers: number;
  revokedHonTotal: number;
  revokedPayments: number;
}

export interface PaymentModeConfig {
  mode: 'EVENT' | 'LIVE';
  updatedAt: string | null;
  lastRevokeResult: RevokeEventPaymentsResult | null;
}
