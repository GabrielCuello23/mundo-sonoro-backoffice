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

export type ProducerProspectStatus = 'PENDING_REVIEW' | 'REVIEWING' | 'NO_CONTACT_DATA' | 'IN_NEGOTIATION' | 'REJECTED' | 'NO_RESPONSE';

export interface ProducerProspect {
  id: string;
  name: string | null;
  youtubeChannelUrl: string | null;
  youtubeHandle: string | null;
  latestVideoTitle: string | null;
  latestVideoSourceUrl: string | null;
  latestBeatVideoId: string | null;
  latestBeatPublishedAt: string | null;
  lastBeatCheckedAt: string | null;
  emails: string[];
  phoneNumbers: string[];
  socialLinks: Record<string, unknown> | null;
  websiteUrl: string | null;
  notes: string | null;
  status: ProducerProspectStatus;
  statusChangedAt: string;
  createdAt: string;
  videos: Array<{ id: string; title: string; sourceUrl: string; publishedAgeLabel: string | null; publishedAt: string | null; beatType: string | null }>;
}


export interface YoutubeBeatSearchInput {
  beatType: string;
  dateFrom: string;
  dateTo: string;
  maxResults: number;
}

export interface YoutubeBeatSearch extends YoutubeBeatSearchInput {
  id: string;
  status: 'RUNNING' | 'COMPLETED' | 'FAILED';
  videosFound: number;
  videosAdded: number;
  producersAdded: number;
  errorCode: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export async function getYoutubeBeatSearches() {
  return (await apiClient.get<{ available: boolean; items: YoutubeBeatSearch[] }>('/admin/youtube-producers/searches')).data;
}

export async function discoverYoutubeBeats(input: YoutubeBeatSearchInput) {
  return (await apiClient.post<YoutubeBeatSearch>('/admin/youtube-producers/searches', input)).data;
}


export async function getProducerProspects(params: {
  page: number;
  pageSize: number;
  q: string;
  type?: ProducerProspectStatus;
  sortBy?: 'RECENT' | 'MOST_PUBLISHED';
  periodDays?: number;
  contact?: 'ANY' | 'EMAIL' | 'SOCIALS' | 'BOTH';
}) {
  return (await apiClient.get<PaginatedResponse<ProducerProspect>>('/admin/youtube-producers', { params })).data;
}

export async function updateProducerProspectStatus(id: string, status: Exclude<ProducerProspectStatus, 'NO_RESPONSE'>) {
  return (await apiClient.patch<ProducerProspect>(`/admin/youtube-producers/${id}/status`, { status })).data;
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

export interface LandingRecommendation {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  rating: number;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface LandingRecommendationsResponse {
  displayCount: number;
  items: LandingRecommendation[];
}

export interface LaunchWaitlistEntry {
  id: string;
  email: string;
  role: 'BUYER' | 'PRODUCER';
  createdAt: string;
  updatedAt: string;
  notifiedAt: string | null;
}

export interface LaunchWaitlistResponse extends PaginatedResponse<LaunchWaitlistEntry> {
  summary: { total: number; producers: number; buyers: number };
  daily: Array<{ day: string; count: number }>;
}

export interface LaunchSettingsResponse {
  launchAt: string;
  betaLimit: number;
  waitlist: { total: number; producers: number; buyers: number };
}

export async function getLaunchSettings() {
  return (await apiClient.get<LaunchSettingsResponse>('/launch')).data;
}

export async function getLaunchWaitlist(params: { page: number; pageSize: number; role?: string; from?: string; to?: string }) {
  return (await apiClient.get<LaunchWaitlistResponse>('/launch/waitlist', { params })).data;
}

export async function updateLaunchSettings(launchAt: string) {
  return (await apiClient.patch<{ launchAt: string }>('/launch/settings', { launchAt })).data;
}

export async function sendLaunchAnnouncement(kind: 'PRELAUNCH' | 'LAUNCH', message?: string) {
  return (await apiClient.post<{ sent: number; total: number; kind: string }>('/launch/announcements', { kind, message })).data;
}

export async function getLandingRecommendations() {
  return (await apiClient.get<LandingRecommendationsResponse>('/admin/landing/recommendations')).data;
}

export async function updateLandingRecommendationCount(displayCount: number) {
  return (await apiClient.patch('/admin/landing/recommendations/settings', { displayCount })).data;
}

export async function saveLandingRecommendation(
  recommendation: Omit<LandingRecommendation, 'id' | 'createdAt' | 'updatedAt' | 'sortOrder'>,
  id?: string,
) {
  const path = id ? `/admin/landing/recommendations/${id}` : '/admin/landing/recommendations';
  return (await (id ? apiClient.patch(path, recommendation) : apiClient.post(path, recommendation))).data;
}

export async function deleteLandingRecommendation(id: string) {
  return (await apiClient.delete(`/admin/landing/recommendations/${id}`)).data;
}

export async function reorderLandingRecommendations(ids: string[]) {
  return (await apiClient.patch('/admin/landing/recommendations/order', { ids })).data as LandingRecommendationsResponse;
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
  pageSize: number;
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

export async function getModerationQueue(page: number, q: string, pageSize = 5) {
  return (await apiClient.get<PaginatedResponse<ModerationBeat>>('/admin/moderation/beats', {
    params: { page, pageSize, q },
  })).data;
}

export async function decideBeatModeration(
  beatId: string,
  decision: 'approve' | 'reject',
  reason: string,
) {
  return (await apiClient.post(`/admin/moderation/beats/${beatId}/decision`, { decision, reason })).data;
}

export async function getModerationDecisions(page: number, pageSize = 5) {
  return (await apiClient.get<PaginatedResponse<AdminAuditLog>>('/admin/moderation/decisions', {
    params: { page, pageSize },
  })).data;
}

export async function getAdminAuditLogs(params: {
  page: number;
  pageSize: number;
  q: string;
  entityType: string;
}) {
  return (await apiClient.get<PaginatedResponse<AdminAuditLog>>('/admin/audit', { params })).data;
}
