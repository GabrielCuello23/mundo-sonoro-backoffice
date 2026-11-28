import { apiClient } from '@/lib/api-client';

export interface ProducerLanding {
  enabled: boolean;
  heroTitle: string | null;
  heroSubtitle: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface ProducerLandingResponse {
  canCustomize: boolean;
  plan: 'FREE' | 'MONTHLY' | 'PRO';
  subscriptionPlan: 'MONTHLY' | 'PRO';
  public: ProducerLanding;
}

export async function getProducerLanding(): Promise<ProducerLandingResponse> {
  const response = await apiClient.get<ProducerLandingResponse>('/settings/landing');
  return response.data;
}

export async function updateProducerLanding(payload: Partial<ProducerLanding>): Promise<ProducerLandingResponse> {
  const response = await apiClient.patch<ProducerLandingResponse>('/settings/landing', payload);
  return response.data;
}
