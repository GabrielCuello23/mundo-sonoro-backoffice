import { apiClient } from "@/lib/api-client";

export interface SubscriptionTicketUser {
  id: string;
  displayName: string;
  email: string;
  username: string | null;
}

export interface SubscriptionTicket {
  id: string;
  code: string;
  plan: "MONTHLY" | "PRO";
  accessDurationMonths: number;
  beatLimit: number;
  status: "AVAILABLE" | "USED";
  createdAt: string;
  usedAt: string | null;
  usedBy: SubscriptionTicketUser | null;
}

export interface SubscriptionTicketsResponse {
  summary: {
    total: number;
    available: number;
    used: number;
  };
  tickets: SubscriptionTicket[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  settings: { beatLimit: number };
}

export interface SubscriptionTicketAnalytics {
  summary: { total: number; available: number; used: number };
  status: Array<{ key: 'available' | 'used'; count: number }>;
  plans: Array<{
    plan: 'MONTHLY' | 'PRO';
    total: number;
    available: number;
    used: number;
  }>;
  countries: Array<{ country: string | null; count: number }>;
  countryDataAvailable: boolean;
  nearLimitUsers: Array<{
    userId: string;
    displayName: string;
    email: string;
    beatCount: number;
    beatLimit: number;
    remaining: number;
    percentage: number;
  }>;
}

export async function getSubscriptionTickets(
  page = 1,
  pageSize = 5,
  search = "",
  status = "all",
) {
  const response = await apiClient.get<SubscriptionTicketsResponse>(
    "/admin/subscription-tickets",
    {
      params: {
        page,
        pageSize,
        ...(search ? { q: search } : {}),
        ...(status !== "all" ? { status } : {}),
      },
    },
  );
  return response.data;
}

export async function createSubscriptionTickets(
  quantity: number,
  plan: SubscriptionTicket["plan"],
  accessDurationMonths: number,
  beatLimit: number,
) {
  const response = await apiClient.post<{ created: number; beatLimit: number }>(
    "/admin/subscription-tickets",
    {
      quantity,
      plan,
      accessDurationMonths,
      beatLimit,
    },
  );
  return response.data;
}

export async function deleteSubscriptionTicket(id: string) {
  const response = await apiClient.delete<{ deleted: boolean; id: string }>(
    `/admin/subscription-tickets/${id}`,
  );
  return response.data;
}

export async function getSubscriptionTicketAnalytics() {
  const response = await apiClient.get<SubscriptionTicketAnalytics>(
    "/admin/subscription-tickets/analytics",
  );
  return response.data;
}

export async function notifyBeatLimitApproaching(userId: string) {
  const response = await apiClient.post<{ sent: boolean; userId: string }>(
    `/admin/subscription-tickets/analytics/${userId}/notify`,
  );
  return response.data;
}
