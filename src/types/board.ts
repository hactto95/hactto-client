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
