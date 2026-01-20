
export interface Interaction {
  userId: string;
  itemId: string;
  rating: number; // 1-5 scale
  timestamp?: string;
}

export interface ItemMetadata {
  itemId: string;
  title: string;
  category: string;
  tags: string[];
  imageUrl?: string;
}

export interface Recommendation {
  userId: string;
  itemId: string;
  score: number;
  reason: string;
}

export interface SummaryInsights {
  popularItems: string[];
  topCategories: string[];
  trendingItems: string[];
}

export interface RecommendationEngineResponse {
  recommendations: Recommendation[];
  summary: SummaryInsights;
}
