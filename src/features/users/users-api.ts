import { apiClient } from '@/lib/api-client';

export type ManagedUserRole = 'BUYER' | 'PRODUCER' | 'STAFF' | 'SUPERADMIN' | 'ADMIN';

export interface ManagedUser {
  id: string;
  email: string;
  username: string | null;
  displayName: string;
  storeName: string | null;
  role: ManagedUserRole;
  isActive: boolean;
  createdAt: string;
}

export interface UsersResponse {
  items: ManagedUser[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  summary: { total: number; producers: number; active: number };
}

export async function getUsers(page = 1, pageSize = 10, search = ''): Promise<UsersResponse> {
  const response = await apiClient.get<UsersResponse>('/users', {
    params: { page, pageSize, ...(search ? { q: search } : {}) },
  });
  return response.data;
}

export async function updateUserRole(id: string, role: ManagedUserRole): Promise<ManagedUser> {
  const response = await apiClient.patch<ManagedUser>(`/users/${id}/role`, { role });
  return response.data;
}

export async function updateUserStatus(id: string, isActive: boolean): Promise<ManagedUser> {
  const response = await apiClient.patch<ManagedUser>(`/users/${id}/status`, { isActive });
  return response.data;
}
