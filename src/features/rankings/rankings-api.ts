import { apiClient } from '@/lib/api-client';

export interface RankingsData {
  topPublishers: Array<{ rank: number; id: string; displayName: string; username: string | null; storeName: string | null; publishedBeats: number }>;
  topSellers: Array<{ rank: number; id: string; displayName: string; username: string | null; storeName: string | null; sales: number; revenue: number }>;
  generatedAt: string;
}

export async function getRankings() {
  return (await apiClient.get<RankingsData>('/rankings')).data;
}
