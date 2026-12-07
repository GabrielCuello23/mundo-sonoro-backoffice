import { apiClient } from "@/lib/api-client";

export interface AssistantAction {
  type: "navigate" | "ticket" | "confirm";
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

export interface AssistantConversationSummary {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function listAssistantConversations() {
  const response = await apiClient.get<AssistantConversationSummary[]>(
    "/assistant/conversations",
  );
  return response.data;
}

export async function getAssistantConversation(id: string) {
  const response = await apiClient.get<{
    id: string;
    messages: Array<{
      id: string;
      role: "user" | "assistant";
      content: string;
      metadata?: Record<string, unknown> | null;
      createdAt: string;
    }>;
  }>(`/assistant/conversations/${id}`);
  return response.data;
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
