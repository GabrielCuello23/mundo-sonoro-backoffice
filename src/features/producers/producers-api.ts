import { apiClient } from '@/lib/api-client';

export interface ProducerSummary {
  id: string;
  username: string;
  displayName: string;
  email: string;
  publishedBeatCount: number;
  isFree: boolean;
  freeAccessEndsAt: string | null;
  createdAt: string;
}

export async function getProducers(): Promise<ProducerSummary[]> {
  const response = await apiClient.get<ProducerSummary[]>('/users/producers');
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

