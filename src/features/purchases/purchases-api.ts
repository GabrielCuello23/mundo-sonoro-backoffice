import { apiClient } from '@/lib/api-client';

export interface PurchaseItem {
  id: string;
  beatId: string;
  licenseId: string;
  title: string;
  licenseName: string;
  priceCents: number;
  createdAt: string;
  producer: { id: string; displayName: string; username: string | null };
}

export interface Purchase {
  id: string;
  buyerEmail: string;
  currency: string;
  totalCents: number;
  status: 'PENDING' | 'PAID' | 'REJECTED' | 'CANCELLED' | 'REFUNDED';
  externalReference: string;
  createdAt: string;
  updatedAt: string;
  items: PurchaseItem[];
  payments: Array<{
    id: string;
    provider: string;
    status: string;
    statusDetail: string | null;
    amountCents: number;
    createdAt: string;
    updatedAt: string;
  }>;
}

export interface PurchasesResponse {
  items: Purchase[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export async function getPurchases(page = 1, pageSize = 20): Promise<PurchasesResponse> {
  const response = await apiClient.get<PurchasesResponse>('/purchases', {
    params: { page, pageSize },
  });
  return response.data;
}

export async function getPurchaseDownloads(orderId: string) {
  const response = await apiClient.get<{ downloads: Array<{ fileName: string; url: string | null }> }>(`/purchases/${orderId}/downloads`);
  return response.data.downloads;
}

export async function getPurchaseContracts(orderId: string) {
  const response = await apiClient.get<{
    orderId: string;
    contracts: Array<{
      orderItemId: string;
      beatId: string;
      title: string;
      licenseName: string;
      contract: {
        id: string;
        status: string;
        version: number;
        content: string;
        contentHash: string;
        acceptedAt: string | null;
        createdAt: string;
      } | null;
    }>;
  }>(`/purchases/${orderId}/contracts`);
  return response.data.contracts;
}

export async function acceptPurchaseContract(orderId: string, contractId: string) {
  const response = await apiClient.post<{ contractId: string; acceptedAt: string }>(`/purchases/${orderId}/contracts/${contractId}/accept`);
  return response.data;
}

export async function downloadPurchaseContracts(orderId: string) {
  const response = await apiClient.get<Blob>(`/purchases/${orderId}/contracts.pdf`, { responseType: 'blob' });
  return response.data;
}

export type BuyerServiceOrder = {
  id: string;
  brief: string;
  agreedPriceCents: number | null;
  revisionsIncluded: number;
  revisionCount: number;
  paymentStatus: string;
  status: string;
  offering: { title: string; category: string };
  deliveries: Array<{ id: string; message: string | null; asset: { downloadUrl?: string | null; originalName: string } | null; createdAt: string }>;
};

export async function getServiceOrders() {
  return (await apiClient.get<BuyerServiceOrder[]>('/service-orders/mine')).data;
}

export type DigitalPurchase = { id: string; buyerEmail: string; priceCents: number; currency: string; status: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED'; createdAt: string; product: { id: string; title: string; type: string; licenseName: string } };
export async function getDigitalPurchases() { return (await apiClient.get<DigitalPurchase[]>('/digital-purchases/mine')).data; }
export async function getDigitalPurchaseDownloads(id: string) { return (await apiClient.get<{ files: Array<{ id: string; label: string; downloadUrl: string | null }> }>(`/digital-purchases/${id}/downloads`)).data.files; }
export async function requestServiceRevision(id: string, note: string) {
  return (await apiClient.post(`/service-orders/${id}/revision`, { note })).data;
}
export async function completeServiceOrder(id: string) {
  return (await apiClient.post(`/service-orders/${id}/complete`)).data;
}
