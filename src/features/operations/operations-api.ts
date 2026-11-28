import { apiClient } from '@/lib/api-client';

export interface OperationOrder {
  id: string;
  buyerEmail: string;
  currency: string;
  totalCents: number;
  subtotalCents: number;
  discountCents: number;
  status: 'PENDING' | 'PAID' | 'REJECTED' | 'CANCELLED' | 'REFUNDED';
  createdAt: string;
  items: Array<{ id: string; title: string; licenseName: string; priceCents: number; producer: { id: string; displayName: string; username: string | null } }>;
  payment: { status: string; statusDetail: string | null; amountCents: number; provider: string; updatedAt: string } | null;
}

export interface OperationPayment {
  id: string;
  orderId: string;
  provider: string;
  status: string;
  statusDetail: string | null;
  amountCents: number;
  marketplaceFeeCents: number;
  updatedAt: string;
  order: { id: string; buyerEmail: string; currency: string; totalCents: number };
}

export async function getOperationOrders() {
  const response = await apiClient.get<OperationOrder[]>('/admin/operations/orders');
  return response.data;
}

export async function getOperationPayments() {
  const response = await apiClient.get<OperationPayment[]>('/admin/operations/payments');
  return response.data;
}

export async function getProducerOrderContracts(orderId: string) {
  const response = await apiClient.get<{
    orderId: string;
    contracts: Array<{
      orderItemId: string;
      title: string;
      licenseName: string;
      contract: { id: string; status: string; version: number; installments: number; content: string; contentHash: string; acceptedAt: string | null; createdAt: string } | null;
    }>;
  }>(`/purchases/producer/orders/${orderId}/contracts`);
  return response.data.contracts;
}
