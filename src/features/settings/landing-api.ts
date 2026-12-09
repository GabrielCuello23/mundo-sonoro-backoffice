import { apiClient } from '@/lib/api-client';

export type LandingBlockType = 'hero' | 'richText' | 'image' | 'catalog' | 'stats' | 'cta' | 'spacer' | 'video' | 'services' | 'contact' | 'licenseInfo';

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
  // The GET response contains database metadata (id and timestamps). Only send
  // fields accepted by UpdateProducerLandingDto; the API rejects unknown keys.
  const editablePayload = {
    enabled: payload.enabled,
    heroTitle: payload.heroTitle,
    heroSubtitle: payload.heroSubtitle,
    logoUrl: payload.logoUrl,
    coverUrl: payload.coverUrl,
    primaryColor: payload.primaryColor,
    secondaryColor: payload.secondaryColor,
    seoTitle: payload.seoTitle,
    seoDescription: payload.seoDescription,
    document: payload.document,
  };
  const response = await apiClient.patch<ProducerLandingResponse>('/settings/landing', editablePayload);
  return response.data;
}

export type LandingColorTarget = { id: string; label: string };
export type LandingColorTargets = { beats: LandingColorTarget[]; licenses: LandingColorTarget[] };

export async function getLandingColorTargets(username: string, language: string): Promise<LandingColorTargets> {
  type BeatOption = { id: string; title: string; licenses: Array<{ id: string; name: string; type: string; priceCents: number }> };
  type OptionsPage = { items: BeatOption[]; pagination: { totalPages: number } };
  const load = async (page: number) => (await apiClient.get<OptionsPage>(`/public/producers/${encodeURIComponent(username)}/catalog-options`, { params: { page, pageSize: 100 } })).data;
  const first = await load(1);
  const beats = [...first.items];
  for (let page = 2; page <= first.pagination.totalPages; page += 4) {
    const pages = await Promise.all(Array.from({ length: Math.min(4, first.pagination.totalPages - page + 1) }, (_, index) => load(page + index)));
    beats.push(...pages.flatMap((result) => result.items));
  }
  const licenses = Array.from(new Map(beats.flatMap((beat) => beat.licenses).map((license) => [`${license.type}:${license.name}:${license.priceCents}`, license])).values());
  return { beats: beats.map((beat) => ({ id: beat.id, label: beat.title })), licenses: licenses.map((license) => ({ id: license.id, label: `${license.name} · ${new Intl.NumberFormat(language, { style: 'currency', currency: 'ARS' }).format(license.priceCents / 100)}` })) };
}
