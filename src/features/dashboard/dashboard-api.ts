import type { DashboardStats, PublicationPoint, RecentBeat } from "@/types";
import { apiClient } from "@/lib/api-client";

export interface DashboardData {
  stats: DashboardStats;
  publicationTrend: PublicationPoint[];
  recentBeats: RecentBeat[];
  rewardsTop: Array<{
    rank: number;
    id: string;
    displayName: string;
    username: string | null;
    referralCode: string | null;
    points: number;
    freeAccessEndsAt: string | null;
    createdAt: string;
  }>;
}

export async function getDashboard(): Promise<DashboardData> {
  const response = await apiClient.get("/admin/dashboard");
  return response.data as DashboardData;
}

export interface ProducerDashboardData {
  stats: {
    totalBeats: number;
    publishedBeats: number;
    draftBeats: number;
    sales: number;
    orders: number;
    grossRevenue: number;
    averageSale: number;
    revenueChange: number | null;
    totalLikes: number;
    plays: number;
    freeDownloads: number;
    conversionRate: number;
  };
  salesTrend: { month: string; monthStart?: string; sales: number; revenue: number }[];
  topBeats: {
    beatId: string;
    title: string;
    sales: number;
    likes: number;
    revenue: number;
  }[];
  topLikedBeats: { beatId: string; title: string; likes: number }[];
  recentSales: {
    orderId: string;
    beatTitle: string;
    licenseName: string;
    amount: number;
    createdAt: string;
  }[];
  period: { from: string; to: string };
}

export async function getProducerDashboard(): Promise<ProducerDashboardData> {
  const response = await apiClient.get("/producer/dashboard");
  return response.data as ProducerDashboardData;
}

export interface BuyerDashboardData {
  user: { id: string; displayName: string; email: string; createdAt: string };
  stats: { likedBeats: number; favoriteProducers: number };
  likedBeats: Array<{
    id: string;
    likedAt: string;
    beat: { id: string; title: string; genre: string | null; mood: string | null; bpm: number | null; likeCount: number; owner: { username: string | null; displayName: string } };
  }>;
  favoriteProducers: Array<{
    id: string;
    favoritedAt: string;
    producer: { id: string; username: string | null; displayName: string; storeName: string | null; publishedBeats: number };
  }>;
}

export async function getBuyerDashboard(): Promise<BuyerDashboardData> {
  const response = await apiClient.get('/buyer/dashboard');
  return response.data as BuyerDashboardData;
}
