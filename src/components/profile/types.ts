export interface RankCounts {
  rank1: number;
  rank2: number;
  rank3: number;
  rank4: number;
  rank5: number;
}

export interface FavoriteNumberItem {
  number: number;
  count: number;
}

export interface ProfileStatsBucket {
  totalCount: number;
  drawnCount: number;
  pendingCount: number;
  totalWins: number;
  winRate: number | null;
  bestRank: number | null;
  ranks: RankCounts;
  favoriteNumbers: FavoriteNumberItem[];
}

export interface UserProfileStatsData {
  buckets: {
    all: ProfileStatsBucket;
    prediction: ProfileStatsBucket;
    personalAnalysis: ProfileStatsBucket;
  };
  community: {
    postCount: number;
    receivedLikes: number;
    archiveFolderCount: number;
  };
}

export type StatsFilterScope = 'all' | 'prediction' | 'personalAnalysis';

export interface ProfileVisibilitySettings {
  showPredictionStats: boolean;
  showFavoriteNumbers: boolean;
  showCommunityStats: boolean;
  showJoinedAt: boolean;
}

export const DEFAULT_PROFILE_VISIBILITY: ProfileVisibilitySettings = {
  showPredictionStats: true,
  showFavoriteNumbers: true,
  showCommunityStats: true,
  showJoinedAt: true,
};
