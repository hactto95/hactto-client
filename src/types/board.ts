import type { ArchiveItemType, ArchiveMatchResult } from './archive';

export type BoardContentFormat = 'PLAIN' | 'HTML';

export interface PostArchiveLinkInput {
  itemType: 'ALGORITHM' | 'PERSONAL';
  itemId: number;
}

export interface PostArchiveLinkItem {
  id?: number; // present for saved links from API
  itemType: ArchiveItemType;
  itemId: number | null;
  episode: number;
  numbers: number[];
  alias: string | null;
  algorithmName: string | null;
  algorithmTier: string | null;
  isPremium: boolean;
  matchResult?: ArchiveMatchResult | null;
}

export type BoardCategory = 'FREE' | 'KNOWHOW' | 'WINNING';
export type BoardCategoryFilter = 'ALL' | BoardCategory;
export type BoardSort = 'latest' | 'likes' | 'views';
export type BoardViewMode = 'list' | 'gallery';

export interface BoardArchivePreview {
  episode: number;
  numbers: number[];
}

export interface BoardPostSummary {
  id: number;
  category: BoardCategory;
  title: string;
  content?: string;
  imageUrl: string | null;
  lottoRank?: number | null;
  lottoRound?: number | null;
  verificationType?: 'QR' | 'ONLINE_OCR' | null;
  viewCount?: number;
  createdAt: string;
  isAi?: boolean;
  isAdmin?: boolean;
  aiPostType?: 'WEEKLY_KNOWHOW' | 'QUANT_ANALYSIS' | null;
  user?: {
    id?: string;
    nickname?: string | null;
    avatarUrl?: string | null;
    equippedBadgeKey?: string | null;
  };
  _count?: { likes: number; comments: number; archiveLinks?: number };
  attachments?: {
    id: number;
    imageUrl: string;
    originalFileName?: string | null;
  }[];
  archivePreview?: BoardArchivePreview | null;
}

export interface BoardCategoryCounts {
  ALL: number;
  FREE: number;
  KNOWHOW: number;
  WINNING: number;
}

export interface BoardHighlightsData {
  hotPosts: BoardPostSummary[];
  latestAiPosts: BoardPostSummary[];
  recentWinnings: BoardPostSummary[];
  categoryCounts: BoardCategoryCounts;
}
