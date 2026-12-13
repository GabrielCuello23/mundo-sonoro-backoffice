import { apiClient } from '@/lib/api-client';

export interface ProducerSummary {
  id: string;
  username: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  publishedBeatCount: number;
  paymentSource: 'paid' | 'code' | 'free' | 'unpaid';
  subscriptionPlan: 'MONTHLY' | 'PRO' | null;
  isFree: boolean;
  freeAccessEndsAt: string | null;
  createdAt: string;
}

export interface ProducersResponse {
  items: ProducerSummary[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface ProducerAnalytics {
  total: number;
  verified: number;
  unverified: number;
  activePaid: number;
  activeCodes: number;
  activeFreeAccess: number;
  activeTrials: number;
  publishedProducers: number;
  plans: { monthly: number; pro: number };
  monthlyRegistrations: Array<{ month: string; count: number }>;
  updatedAt: string;
}

export async function getProducers(page = 1, pageSize = 5, search = '', paymentSource: 'all' | 'paid' | 'code' | 'free' | 'unpaid' = 'all', emailVerification = 'all'): Promise<ProducersResponse> {
  const response = await apiClient.get<ProducersResponse>('/users/producers', {
    params: { page, pageSize, paymentSource, emailVerification, ...(search ? { q: search } : {}) },
  });
  return response.data;
}

export async function getProducerAnalytics(): Promise<ProducerAnalytics> {
  const response = await apiClient.get<ProducerAnalytics>('/users/producers/analytics');
  return response.data;
}

export async function grantProducerFreeAccess(id: string, months: number) {
  const response = await apiClient.patch<{ userId: string; isFree: boolean; freeAccessEndsAt: string }>(
    `/users/${id}/free-access`,
    { months },
  );
  return response.data;
}

export async function revokeProducerFreeAccess(id: string) {
  const response = await apiClient.delete<{ userId: string; isFree: boolean; freeAccessEndsAt: null }>(
    `/users/${id}/free-access`,
  );
  return response.data;
}

