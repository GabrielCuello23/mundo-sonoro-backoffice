import { apiClient } from '@/lib/api-client';

export interface RewardsData {
  referralCode: string | null;
  emailVerified: boolean;
  pointsBalance: number;
  pointsToFreeMonth: number;
  canRedeem: boolean;
  lastSpinAt: string | null;
  nextSpinAt: string | null;
  canSpin: boolean;
  subscription: { status: string; isFree: boolean; freeAccessEndsAt: string | null; currentPeriodEndsAt: string | null };
  transactions: Array<{ id: string; pointsDelta: number; type: string; description: string; createdAt: string }>;
}

export async function getRewards() {
  return (await apiClient.get<RewardsData>('/producer/rewards')).data;
}

export async function spinRewards() {
  return (await apiClient.post<RewardsData & { points: number }>('/producer/rewards/spin')).data;
}

export async function redeemRewards() {
  return (await apiClient.post<RewardsData & { freeAccessEndsAt: string }>('/producer/rewards/redeem')).data;
}
