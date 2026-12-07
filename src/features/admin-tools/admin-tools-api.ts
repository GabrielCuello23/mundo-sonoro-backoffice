import { apiClient } from '@/lib/api-client';

export interface BusinessOverview {
  from: string;
  to: string;
  newUsers: number;
  newProducers: number;
  activeSubscriptions: number;
  activeTrials: number;
  trialConversions: number;
  renewals: number;
  churnedSubscriptions: number;
  subscriptionPayments: number;
  subscriptionRevenue: Record<string, number>;
}

export interface AdminRewardTransaction {
  id: string;
  type: 'REFERRAL_PURCHASE' | 'DAILY_SPIN' | 'MONTH_REDEEMED' | 'ADMIN_ADJUSTMENT';
  pointsDelta: number;
  description: string;
  metadata: unknown;
  createdAt: string;
  producer: {
    id: string;
    email: string;
    displayName: string;
    username: string | null;
    referralCode: string | null;
    pointsBalance: number;
  };
  order: {
    id: string;
    status: string;
    totalCents: number;
    currency: string;
    buyerEmail: string;
    referralCode: string | null;
    createdAt: string;
  } | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface ModerationBeat {
  id: string;
  title: string;
  genre: string | null;
  mood: string | null;
  bpm: number | null;
  createdAt: string;
  audio: { audioUrl: string | null; originalName: string };
  cover: { imageUrl: string } | null;
  licenses: Array<{ id: string; name: string; enabled: boolean; priceCents: number }>;
  producer: { id: string; displayName: string; username: string | null; email: string };
}

export interface AdminAuditLog {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  createdAt: string;
  user: { id: string; displayName: string; email: string } | null;
}

export async function getBusinessOverview(from: string, to: string) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  end.setDate(end.getDate() + 1);
  return (await apiClient.get<BusinessOverview>('/admin/business/overview', {
    params: { from: start.toISOString(), to: end.toISOString() },
  })).data;
}

export async function getAdminRewardTransactions(params: {
  page: number;
  q: string;
  type: string;
  from?: string;
  to?: string;
}) {
  return (await apiClient.get<PaginatedResponse<AdminRewardTransaction> & { summary: Array<{type: string; count: number; pointsDelta: number}> }>(
    '/admin/rewards', { params },
  )).data;
}

export interface AdminRewardAnalytics {
  topBalances: Array<{ id: string; displayName: string; username: string | null; points: number }>;
  topEarners: Array<{ id: string; displayName: string; username: string | null; points: number }>;
}

export async function getAdminRewardAnalytics(params: { from?: string; to?: string }) {
  return (await apiClient.get<AdminRewardAnalytics>('/admin/rewards/analytics', { params })).data;
}

export async function adjustAdminRewardPoints(
  producerId: string,
  pointsDelta: number,
  reason: string,
) {
  return (await apiClient.post(`/admin/rewards/${producerId}/adjustment`, { pointsDelta, reason })).data;
}

export async function getModerationQueue(page: number, q: string) {
  return (await apiClient.get<PaginatedResponse<ModerationBeat>>('/admin/moderation/beats', {
    params: { page, q },
  })).data;
}

export async function decideBeatModeration(
  beatId: string,
  decision: 'approve' | 'reject',
  reason: string,
) {
  return (await apiClient.post(`/admin/moderation/beats/${beatId}/decision`, { decision, reason })).data;
}

export async function getModerationDecisions(page: number) {
  return (await apiClient.get<PaginatedResponse<AdminAuditLog>>('/admin/moderation/decisions', {
    params: { page, pageSize: 10 },
  })).data;
}

export async function getAdminAuditLogs(params: {
  page: number;
  q: string;
  entityType: string;
}) {
  return (await apiClient.get<PaginatedResponse<AdminAuditLog>>('/admin/audit', { params })).data;
}
