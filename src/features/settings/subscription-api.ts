import { apiClient } from '@/lib/api-client';

export interface ProducerSubscription {
  status: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'PAST_DUE' | 'CANCELLED';
  plan: 'FREE' | 'MONTHLY' | 'PRO';
  subscriptionPlan: 'MONTHLY' | 'PRO';
  isPro: boolean;
  canUseProStorefront: boolean;
  isTrial: boolean;
  isActive: boolean;
  isFree: boolean;
  isPaid: boolean;
  sixMonthPromoAvailable: boolean;
  accessSource: 'TRIAL' | 'FREE_ACCESS' | 'PAID' | 'NONE';
  inactivityWarning: boolean;
  inactivityDaysLeft: number;
  canUpload: boolean;
  beatCount: number;
  beatLimit: number | null;
  trialEndsAt: string;
  freeAccessEndsAt: string | null;
  currentPeriodEndsAt: string | null;
  monthlyPrice: number;
  currency: string;
  plans: {
    MONTHLY: { price: number; currency: string };
    PRO: { price: number; currency: string };
  };
}

export async function getProducerSubscription(): Promise<ProducerSubscription> {
  const response = await apiClient.get<ProducerSubscription>('/producer/subscription');
  return response.data;
}
