import { apiClient } from '@/lib/api-client';

export type MembershipPlan = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  currency: string;
  monthlyDownloads: number;
  benefits: string[];
  active: boolean;
  sortOrder: number;
  _count?: { subscriptions: number; contents: number };
};

export type MembershipContent = {
  id: string;
  title: string;
  description: string | null;
  type: 'AUDIO' | 'VIDEO' | 'DOWNLOAD' | 'POST';
  externalUrl: string | null;
  publishedAt: string;
  plan: { id: string; name: string } | null;
};

export const getMembershipPlans = async () => (await apiClient.get<MembershipPlan[]>('/producer/memberships/plans')).data;
export const getMembershipContent = async () => (await apiClient.get<MembershipContent[]>('/producer/memberships/content')).data;

export async function createMembershipPlan(payload: {
  name: string; description?: string; priceCents: number; currency: string; monthlyDownloads: number; benefits: string[]; sortOrder: number;
}) {
  return (await apiClient.post<MembershipPlan>('/producer/memberships/plans', payload)).data;
}

export async function updateMembershipPlan(id: string, payload: Partial<MembershipPlan>) {
  return (await apiClient.patch<MembershipPlan>(`/producer/memberships/plans/${id}`, payload)).data;
}

export async function createMembershipContent(payload: {
  title: string; description?: string; type: MembershipContent['type']; planId?: string; externalUrl?: string;
}) {
  return (await apiClient.post<MembershipContent>('/producer/memberships/content', payload)).data;
}
