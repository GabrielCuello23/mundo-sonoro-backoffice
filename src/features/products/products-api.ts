import { apiClient } from '@/lib/api-client';
import { uploadFileAsset, type AudioAsset } from '../catalog/catalog-api';

export type DigitalProduct = {
  id: string;
  title: string;
  type: string;
  priceCents: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  licenseName: string;
  files: Array<{ id: string; role: string; label: string | null; asset: AudioAsset }>;
  cover: { id: string; imageUrl?: string | null } | null;
  preview: { id: string; audioUrl?: string | null } | null;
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
export const getServiceOfferings = async () => (await apiClient.get<ServiceOffering[]>('/service-offerings/mine')).data;
export const getServiceOrders = async () => (await apiClient.get<ServiceOrder[]>('/service-orders/mine')).data;
export const updateServiceOrderStatus = async (id: string, status: ServiceOrder['status']) => (await apiClient.patch(`/service-orders/${id}/status`, { status })).data;
export const deliverServiceOrder = async (id: string, assetId?: string, message?: string) => (await apiClient.post(`/service-orders/${id}/deliver`, { assetId, message })).data;

export async function createDigitalProduct(payload: {
  title: string; description?: string; type: string; tags: string[]; genre?: string; bpm?: number;
  priceCents: number; licenseName: string; licenseTerms?: string; clearanceNote?: string;
  previewAudioAssetId: string; coverAssetId?: string; status: 'DRAFT';
}) {
  return (await apiClient.post<DigitalProduct>('/digital-products', payload)).data;
}

export async function attachDigitalProductFile(productId: string, assetId: string, label?: string) {
  return (await apiClient.post(`/digital-products/${productId}/files`, { assetId, label, role: 'DOWNLOAD' })).data;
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
