import { apiClient } from "@/lib/api-client";

export interface OperationOrder {
  id: string;
  buyerEmail: string;
  currency: string;
  totalCents: number;
  subtotalCents: number;
  discountCents: number;
  status: "PENDING" | "PAID" | "REJECTED" | "CANCELLED" | "REFUNDED";
  createdAt: string;
  items: Array<{
    id: string;
    title: string;
    licenseName: string;
    priceCents: number;
    producer: { id: string; displayName: string; username: string | null };
  }>;
  payment: {
    status: string;
    statusDetail: string | null;
    amountCents: number;
    provider: string;
    updatedAt: string;
  } | null;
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
  order: {
    id: string;
    buyerEmail: string;
    currency: string;
    totalCents: number;
  };
}

export interface PaginatedOperationOrders {
  items: OperationOrder[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export async function getOperationOrders(
  page = 1,
  pageSize = 10,
): Promise<PaginatedOperationOrders> {
  const response = await apiClient.get<PaginatedOperationOrders>(
    "/admin/operations/orders",
    { params: { page, pageSize } },
  );
  return response.data;
}

export interface PaginatedOperationPayments {
  items: OperationPayment[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export async function getOperationPayments(
  page = 1,
  pageSize = 10,
): Promise<PaginatedOperationPayments> {
  const response = await apiClient.get<PaginatedOperationPayments>(
    "/admin/operations/payments",
    { params: { page, pageSize } },
  );
  return response.data;
}

export async function getProducerOrderContracts(orderId: string) {
  const response = await apiClient.get<{
    orderId: string;
    contracts: Array<{
      orderItemId: string;
      title: string;
      licenseName: string;
      contract: {
        id: string;
        status: string;
        version: number;
        installments: number;
        content: string;
        contentHash: string;
        acceptedAt: string | null;
        createdAt: string;
      } | null;
    }>;
  }>(`/purchases/producer/orders/${orderId}/contracts`);
  return response.data.contracts;
}
