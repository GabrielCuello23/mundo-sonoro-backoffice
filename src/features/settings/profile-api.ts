import { apiClient } from '@/lib/api-client';

export interface Profile {
  id: string;
  email: string;
  username: string | null;
  displayName: string;
  storeName: string | null;
  bio: string | null;
  socialLinks: Record<string, string> | null;
  publicContactEmail: string | null;
  paypalEmail: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  role: string;
  createdAt: string;
  musicPreferences: string[];
  surpriseMe: boolean;
}

export async function getProfile(): Promise<Profile> {
  const response = await apiClient.get<Profile>('/users/me');
  return response.data;
}

export async function getPasswordStatus(): Promise<{ hasPassword: boolean }> {
  const response = await apiClient.get<{ hasPassword: boolean }>("/auth/password/status");
  return response.data;
}

export async function changePassword(payload: {
  currentPassword?: string;
  newPassword: string;
}): Promise<void> {
  await apiClient.post("/auth/password/change", payload);
}

export async function updateProfile(payload: Partial<Pick<Profile, 'displayName' | 'username' | 'storeName' | 'bio' | 'socialLinks' | 'publicContactEmail' | 'paypalEmail' | 'musicPreferences' | 'surpriseMe'>> & { avatarAssetId?: string | null }): Promise<Profile> {
  const response = await apiClient.patch<Profile>('/users/me', payload);
  return response.data;
}

export async function uploadAvatar(file: File, onProgress: (progress: number) => void): Promise<Profile> {
  const intentResponse = await apiClient.post<{ file: { id: string }; uploadUrl: string }>('/users/me/avatar/upload-intents', {
    originalName: file.name,
    contentType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    kind: 'IMAGE',
  });
  const uploadResponse = await fetch(intentResponse.data.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!uploadResponse.ok) throw new Error('El almacenamiento rechazó la imagen.');
  onProgress(90);
  await apiClient.post(`/users/me/avatar/${intentResponse.data.file.id}/complete`);
  for (let attempt = 0; attempt < 240; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const statusResponse = await apiClient.get<{ status: 'SCANNING' | 'READY' }>(
      `/files/${intentResponse.data.file.id}`,
    );
    if (statusResponse.data.status === 'READY') break;
    if (attempt === 239) throw new Error('El análisis de seguridad de la imagen está tardando más de lo esperado.');
    onProgress(Math.min(99, 90 + Math.round((attempt / 240) * 9)));
  }
  onProgress(95);
  const updated = await updateProfile({ avatarAssetId: intentResponse.data.file.id });
  onProgress(100);
  return updated;
}

export async function requestEmailVerification(): Promise<{ message: string; devCode?: string; delivery: string }> {
  const response = await apiClient.post('/auth/email/verification/request');
  return response.data;
}

export async function verifyEmailVerification(code: string): Promise<{ user: { emailVerified: boolean } }> {
  const response = await apiClient.post('/auth/email/verification/verify', { code });
  return response.data;
}

export interface MercadoPagoConnection {
  connected: boolean;
  mpUserId?: string;
  mpNickname?: string | null;
  connectedAt?: string;
  tokenExpiresAt?: string | null;
}

export async function getMercadoPagoConnection(): Promise<MercadoPagoConnection> {
  const response = await apiClient.get<MercadoPagoConnection>('/payments/mercadopago/account');
  return response.data;
}

export async function disconnectMercadoPago(): Promise<void> {
  await apiClient.post('/payments/mercadopago/disconnect');
}
