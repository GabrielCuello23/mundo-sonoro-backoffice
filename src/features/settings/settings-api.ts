import { apiClient } from '@/lib/api-client';
import type { BeatLicense, LicensePreset } from '@/features/catalog/catalog-api';

export type LicensePresetPayload = {
  name: string;
  description?: string;
  isDefault?: boolean;
  items: Omit<BeatLicense, 'id'>[];
};

export async function getLicensePresets(): Promise<LicensePreset[]> {
  const response = await apiClient.get<LicensePreset[]>('/settings/license-presets');
  return response.data;
}

export async function createLicensePreset(payload: LicensePresetPayload): Promise<LicensePreset> {
  const response = await apiClient.post<LicensePreset>('/settings/license-presets', payload);
  return response.data;
}

export async function updateLicensePreset(id: string, payload: Partial<LicensePresetPayload>): Promise<LicensePreset> {
  const response = await apiClient.patch<LicensePreset>(`/settings/license-presets/${id}`, payload);
  return response.data;
}

export async function deleteLicensePreset(id: string): Promise<void> {
  await apiClient.delete(`/settings/license-presets/${id}`);
}

