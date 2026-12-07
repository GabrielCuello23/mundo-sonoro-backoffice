import { apiClient } from '@/lib/api-client';

export type LandingBlockType = 'hero' | 'richText' | 'image' | 'catalog' | 'stats' | 'cta' | 'spacer';

export interface LandingBlock {
  id: string;
  type: LandingBlockType;
  settings: Record<string, string | number | boolean | null>;
}

export interface LandingDocument {
  version: 1;
  blocks: LandingBlock[];
}

export interface ProducerLanding {
  id?: string;
  enabled: boolean;
  heroTitle: string | null;
  heroSubtitle: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  seoTitle: string | null;
  seoDescription: string | null;
  document?: LandingDocument | null;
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
