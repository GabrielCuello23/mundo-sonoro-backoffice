import { apiClient } from "@/lib/api-client";

export interface AssistantAction {
  type: "navigate" | "ticket";
  path?: string;
  id?: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  action?: AssistantAction | null;
  metadata?: Record<string, unknown> | null;
  createdAt?: string;
}

export interface AssistantResponse {
  conversationId: string;
  message: AssistantMessage;
}

export async function sendAssistantMessage(payload: {
  conversationId?: string;
  message: string;
  language: string;
  pagePath: string;
}) {
  const response = await apiClient.post<AssistantResponse>(
    "/assistant/messages",
    payload,
  );
  return response.data;
}
