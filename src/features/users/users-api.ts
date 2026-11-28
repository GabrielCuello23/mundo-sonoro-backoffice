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

export async function getUsers(): Promise<ManagedUser[]> {
  const response = await apiClient.get<ManagedUser[]>('/users');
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
