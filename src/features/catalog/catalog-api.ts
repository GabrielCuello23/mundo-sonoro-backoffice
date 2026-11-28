import { apiClient } from '@/lib/api-client';

export interface AudioAsset {
  id: string;
  originalName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'AUDIO' | 'IMAGE' | 'STEMS' | 'MIDI' | 'DOCUMENT';
  status: 'PENDING' | 'READY' | 'FAILED';
  createdAt: string;
  audioUrl?: string;
  imageUrl?: string;
  downloadUrl?: string;
}

export interface BeatLicense {
  id?: string;
  type: 'BASIC' | 'PREMIUM' | 'UNLIMITED' | 'EXCLUSIVE';
  name: string;
  priceCents: number;
  deliveryFormat: string;
  maxStreams: number | null;
  maxDownloads: number | null;
  maxVideos: number | null;
  commercialUse: boolean;
  exclusive: boolean;
  terms?: string | null;
  requiresCredit?: boolean;
  enabled: boolean;
  sortOrder: number;
}

export interface LicensePreset {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  items: BeatLicense[];
}

export interface Beat {
  id: string;
  title: string;
  description: string | null;
  tags: string[];
  genre: string | null;
  mood: string | null;
  bpm: number | null;
  musicalKey: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  scheduledAt: string | null;
  freeDownloadEnabled: boolean;
  freeDownloadMode: 'PERSONAL' | 'COMMERCIAL';
  freeDownloadLicense: BeatLicense | null;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  audio: { id: string; originalName: string; extension: string; sizeBytes: number; audioUrl: string };
  cover: { id: string; originalName: string; imageUrl: string } | null;
  licenses: BeatLicense[];
}

export interface BeatFile {
  id: string;
  role: 'MASTER' | 'STEMS' | 'MIDI' | 'LICENSE' | 'OTHER';
  label: string | null;
  sortOrder: number;
  asset: AudioAsset;
}

export async function getAudioAssets(): Promise<AudioAsset[]> {
  const response = await apiClient.get<AudioAsset[]>('/files');
  return response.data;
}

export async function uploadAudioAsset(
  file: File,
  onProgress: (progress: number) => void,
): Promise<AudioAsset> {
  return uploadFileAsset(file, 'AUDIO', onProgress);
}

export async function uploadFileAsset(
  file: File,
  kind: 'AUDIO' | 'IMAGE' | 'STEMS' | 'MIDI' | 'DOCUMENT',
  onProgress: (progress: number) => void,
): Promise<AudioAsset & { imageUrl?: string }> {
  const intentResponse = await apiClient.post<{
    file: AudioAsset;
    uploadUrl: string;
  }>('/files/upload-intents', {
    originalName: file.name,
    contentType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    kind,
  });
  const { file: asset, uploadUrl } = intentResponse.data;

  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!uploadResponse.ok) throw new Error('R2 rechazó la subida del archivo.');
  onProgress(90);

  const completeResponse = await apiClient.post<AudioAsset & { imageUrl?: string }>(`/files/${asset.id}/complete`);
  onProgress(100);
  return completeResponse.data;
}

export async function getBeats(): Promise<Beat[]> {
  const response = await apiClient.get<Beat[]>('/beats/mine');
  return response.data;
}

export async function getBeat(id: string): Promise<Beat> {
  const response = await apiClient.get<Beat>(`/beats/mine/${id}`);
  return response.data;
}

export async function getBeatFiles(id: string): Promise<BeatFile[]> {
  const response = await apiClient.get<BeatFile[]>(`/beats/${id}/files`);
  return response.data;
}

export async function attachBeatFile(id: string, payload: { assetId: string; role: BeatFile['role']; label?: string }) {
  const response = await apiClient.post<BeatFile>(`/beats/${id}/files`, payload);
  return response.data;
}

export async function getLicensePresets(): Promise<LicensePreset[]> {
  const response = await apiClient.get<LicensePreset[]>('/settings/license-presets');
  return response.data;
}

export async function createBeat(payload: {
  audioAssetId: string;
  coverAssetId?: string;
  licensePresetId?: string;
  title: string;
  description?: string;
  tags: string[];
  genre?: string;
  mood?: string;
  bpm?: number;
  musicalKey?: string;
  freeDownloadEnabled?: boolean;
  freeDownloadMode?: 'PERSONAL' | 'COMMERCIAL';
  scheduledAt?: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  licenses: Omit<BeatLicense, 'id'>[];
}): Promise<Beat> {
  const response = await apiClient.post<Beat>('/beats', payload);
  return response.data;
}

export async function updateBeatStatus(
  id: string,
  status: Beat['status'],
  scheduledAt?: string | null,
): Promise<Beat> {
  const response = await apiClient.patch<Beat>(`/beats/${id}/status`, {
    status,
    scheduledAt,
  });
  return response.data;
}

export async function updateBeat(id: string, payload: {
  audioAssetId?: string;
  coverAssetId?: string | null;
  title?: string;
  description?: string | null;
  tags?: string[];
  genre?: string | null;
  mood?: string | null;
  bpm?: number | null;
  musicalKey?: string | null;
  freeDownloadEnabled?: boolean;
  freeDownloadMode?: 'PERSONAL' | 'COMMERCIAL';
  scheduledAt?: string | null;
  status?: Beat['status'];
  licenses?: Omit<BeatLicense, 'id'>[];
}): Promise<Beat> {
  const response = await apiClient.patch<Beat>(`/beats/${id}`, payload);
  return response.data;
}
