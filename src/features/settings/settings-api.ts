import { apiClient } from '@/lib/api-client';
import type { BeatLicense, LicensePreset } from '@/features/catalog/catalog-api';

export type LicensePresetPayload = {
  name: string;
  description?: string;
  isDefault?: boolean;
  contractVersion?: string;
  items: Omit<BeatLicense, 'id'>[];
};

export type LicenseAuditEntry = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  createdAt: string;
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

export async function getLicenseAudit(): Promise<LicenseAuditEntry[]> {
  const response = await apiClient.get<LicenseAuditEntry[]>('/settings/license-presets/audit');
  return response.data;
}

