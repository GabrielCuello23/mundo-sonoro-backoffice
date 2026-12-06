import { apiClient } from "@/lib/api-client";

export interface NotificationItem {
  id: string;
  type:
    | "BEAT_LIKED"
    | "BEAT_PLAYED"
    | "FREE_DOWNLOAD"
    | "ORDER_PAID"
    | "PAYMENT_FAILED"
    | "FILE_READY"
    | "OFFER_RECEIVED"
    | "OFFER_COUNTERED"
    | "OFFER_ACCEPTED"
    | "OFFER_REJECTED"
    | "OFFER_MESSAGE";
  title: string;
  message: string;
  entityId: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  unreadCount: number;
  items: NotificationItem[];
}

export async function getNotifications(): Promise<NotificationsResponse> {
  const response = await apiClient.get<NotificationsResponse>("/notifications");
  return response.data;
}

export function openNotificationsStream() {
  return new EventSource(apiClient.getUri({ url: "/notifications/stream" }), {
    withCredentials: true,
  });
}

export async function markNotificationRead(id: string) {
  await apiClient.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead() {
  await apiClient.patch("/notifications/read-all");
}
