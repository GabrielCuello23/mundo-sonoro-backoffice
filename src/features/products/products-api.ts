import { apiClient } from '@/lib/api-client';
import { uploadFileAsset, type AudioAsset } from '../catalog/catalog-api';

export type DigitalProduct = {
  id: string;
  title: string;
  type: string;
  priceCents: number;
  soundCount: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  visibility: 'PUBLIC' | 'PRIVATE' | 'UNLISTED';
  scheduledAt: string | null;
  licenseName: string;
  licenses: Array<{ id: string; kind: 'ROYALTY_FREE' | 'FUTURE_PARTICIPATION'; name: string; priceCents: number; terms: string | null; futureParticipation: boolean; profitShareBps: number; publishingShareBps: number; enabled: boolean }>;
  collaborators: Array<{ id: string; name: string; role: string | null; profitShareBps: number; publishingShareBps: number }>;
  previews: Array<{ id: string; label: string | null; audioUrl: string | null }>;
  files: Array<{ id: string; role: string; label: string | null; asset: AudioAsset }>;
  cover: { id: string; imageUrl?: string | null } | null;
  preview: { id: string; audioUrl?: string | null } | null;
};

export type DigitalLicenseSale = {
  id: string; status: string; buyerEmail: string; priceCents: number; licenseName: string; licenseKind: string;
  profitShareBps: number; publishingShareBps: number; contractId: string | null; contractStatus: string | null; createdAt: string;
};

export type ServiceOffering = {
  id: string;
  title: string;
  category: string;
  description: string;
  priceCents: number;
  deliveryDays: number;
  revisionsIncluded: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  includes: string[];
};

export type ServiceOrder = {
  id: string;
  buyerEmail: string;
  brief: string;
  agreedPriceCents: number | null;
  deliveryDays: number;
  revisionsIncluded: number;
  revisionCount: number;
  paymentStatus: string;
  status: 'REQUESTED' | 'ACCEPTED' | 'IN_PROGRESS' | 'REVISION' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
  offering: { title: string; category: string };
  files: Array<{ id: string; label: string | null; asset: AudioAsset }>;
  deliveries: Array<{ id: string; message: string | null; asset: AudioAsset | null; createdAt: string }>;
};

export const getDigitalProducts = async () => (await apiClient.get<DigitalProduct[]>('/digital-products/mine')).data;
export const getDigitalProductLicenseSales = async (id: string) => (await apiClient.get<DigitalLicenseSale[]>(`/digital-products/${id}/license-sales`)).data;
export const getServiceOfferings = async () => (await apiClient.get<ServiceOffering[]>('/service-offerings/mine')).data;
export const getServiceOrders = async () => (await apiClient.get<ServiceOrder[]>('/service-orders/mine')).data;
export const updateServiceOrderStatus = async (id: string, status: ServiceOrder['status']) => (await apiClient.patch(`/service-orders/${id}/status`, { status })).data;
export const deliverServiceOrder = async (id: string, assetId?: string, message?: string) => (await apiClient.post(`/service-orders/${id}/deliver`, { assetId, message })).data;

export async function createDigitalProduct(payload: {
  title: string; description?: string; type: string; tags: string[]; genre?: string; bpm?: number;
  priceCents: number; licenseName: string; licenseTerms?: string; clearanceNote?: string;
  previewAudioAssetId: string; previewAudioAssetIds?: string[]; coverAssetId?: string; soundCount?: number;
  visibility?: 'PUBLIC' | 'PRIVATE' | 'UNLISTED'; scheduledAt?: string | null;
  licenses?: Array<{ kind: 'ROYALTY_FREE' | 'FUTURE_PARTICIPATION'; name: string; priceCents: number; terms?: string; futureParticipation: boolean; profitShareBps: number; publishingShareBps: number }>;
  collaborators?: Array<{ name: string; role?: string; profitShareBps: number; publishingShareBps: number }>;
  status: 'DRAFT';
}) {
  return (await apiClient.post<DigitalProduct>('/digital-products', payload)).data;
}

export async function attachDigitalProductFile(productId: string, assetId: string, label?: string) {
  return (await apiClient.post(`/digital-products/${productId}/files`, { assetId, label, role: 'DOWNLOAD' })).data;
}

export async function attachDigitalProductPreview(productId: string, assetId: string, label?: string, sortOrder?: number) {
  return (await apiClient.post(`/digital-products/${productId}/previews`, { assetId, label, sortOrder })).data;
}

export async function updateDigitalProductStatus(id: string, status: DigitalProduct['status']) {
  return (await apiClient.patch<DigitalProduct>(`/digital-products/${id}`, { status })).data;
}

export async function createServiceOffering(payload: {
  title: string; category: string; description: string; priceCents: number; deliveryDays: number;
  revisionsIncluded: number; includes: string[]; status: 'PUBLISHED';
}) {
  return (await apiClient.post<ServiceOffering>('/service-offerings', payload)).data;
}

export async function uploadProductFile(file: File, kind: 'AUDIO' | 'IMAGE' | 'DOCUMENT') {
  return uploadFileAsset(file, kind, () => undefined);
}
