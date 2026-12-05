import { apiClient } from "@/lib/api-client";

export interface AudioAsset {
  id: string;
  originalName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  kind: "AUDIO" | "IMAGE" | "STEMS" | "MIDI" | "DOCUMENT";
  status: "PENDING" | "SCANNING" | "READY" | "INFECTED" | "FAILED";
  createdAt: string;
  audioUrl?: string;
  imageUrl?: string;
  downloadUrl?: string;
}

export interface BeatLicense {
  id?: string;
  type: "BASIC" | "PREMIUM" | "UNLIMITED" | "EXCLUSIVE" | "CUSTOM";
  name: string;
  priceCents: number;
  deliveryFormat: string;
  maxStreams: number | null;
  maxDownloads: number | null;
  maxVideos: number | null;
  commercialUse: boolean;
  exclusive: boolean;
  includesStems?: boolean;
  terms?: string | null;
  requiresCredit?: boolean;
  enabled: boolean;
  sortOrder: number;
  version?: number;
  contractVersion?: string;
}

export interface LicensePreset {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  version?: number;
  contractVersion?: string;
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
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  scheduledAt: string | null;
  freeDownloadEnabled: boolean;
  exclusiveSoldAt?: string | null;
  freeDownloadMode: "PERSONAL" | "COMMERCIAL";
  freeDownloadLicense: BeatLicense | null;
  likeCount: number;
  createdAt: string;
  updatedAt: string;
  audio: {
    id: string;
    originalName: string;
    extension: string;
    sizeBytes: number;
    audioUrl: string;
  };
  cover: { id: string; originalName: string; imageUrl: string } | null;
  licenses: BeatLicense[];
}

export interface BeatFile {
  id: string;
  role: "MASTER" | "STEMS" | "MIDI" | "LICENSE" | "OTHER";
  label: string | null;
  sortOrder: number;
  asset: AudioAsset;
}

export interface PaginatedAudioAssets {
  items: AudioAsset[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export function isAudioNotPlayableError(error: unknown): boolean {
  const candidate = error as {
    response?: { data?: { code?: string } };
    message?: string;
  };
  return candidate.message === "AUDIO_NOT_PLAYABLE" || candidate.response?.data?.code === "AUDIO_NOT_PLAYABLE";
}

export async function getAudioAssets(
  page = 1,
  pageSize = 10,
): Promise<PaginatedAudioAssets> {
  const response = await apiClient.get<PaginatedAudioAssets>("/files", {
    params: { page, pageSize },
  });
  return response.data;
}

export async function getAudioAssetItems(
  page = 1,
  pageSize = 50,
): Promise<AudioAsset[]> {
  return (await getAudioAssets(page, pageSize)).items;
}

export async function uploadAudioAsset(
  file: File,
  onProgress: (progress: number) => void,
): Promise<AudioAsset> {
  return uploadFileAsset(file, "AUDIO", onProgress);
}

export async function uploadFileAsset(
  file: File,
  kind: "AUDIO" | "IMAGE" | "STEMS" | "MIDI" | "DOCUMENT",
  onProgress: (progress: number) => void,
): Promise<AudioAsset & { imageUrl?: string }> {
  if (kind === "AUDIO") await validatePlayableAudioFile(file);
  const intentResponse = await apiClient.post<{
    file: AudioAsset;
    uploadUrl: string;
  }>("/files/upload-intents", {
    originalName: file.name,
    contentType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    kind,
  });
  const { file: asset, uploadUrl } = intentResponse.data;

  const uploadResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!uploadResponse.ok) throw new Error("R2 rechazó la subida del archivo.");
  onProgress(90);

  const completeResponse = await apiClient.post<
    AudioAsset & { imageUrl?: string }
  >(`/files/${asset.id}/complete`);
  let completed = completeResponse.data;
  for (
    let attempt = 0;
    attempt < 240 && completed.status !== "READY";
    attempt += 1
  ) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const statusResponse = await apiClient.get<
      AudioAsset & { imageUrl?: string }
    >(`/files/${asset.id}`);
    completed = statusResponse.data;
    onProgress(Math.min(99, 90 + Math.round((attempt / 240) * 9)));
  }
  if (completed.status !== "READY") {
    throw new Error(
      "El análisis de seguridad del archivo está tardando más de lo esperado.",
    );
  }
  onProgress(100);
  return completed;
}

async function validatePlayableAudioFile(file: File): Promise<void> {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "flac") return;
  const objectUrl = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      const audio = new Audio();
      const timeout = window.setTimeout(() => reject(new Error("AUDIO_NOT_PLAYABLE")), 15_000);
      const cleanup = () => {
        window.clearTimeout(timeout);
        audio.removeAttribute("src");
        audio.load();
        URL.revokeObjectURL(objectUrl);
      };
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          cleanup();
          resolve();
        } else {
          cleanup();
          reject(new Error("AUDIO_NOT_PLAYABLE"));
        }
      };
      audio.onerror = () => {
        cleanup();
        reject(new Error("AUDIO_NOT_PLAYABLE"));
      };
      audio.src = objectUrl;
    });
  } catch (error) {
    if (error instanceof Error && error.message === "AUDIO_NOT_PLAYABLE") throw error;
    throw new Error("AUDIO_NOT_PLAYABLE");
  }
}

export interface PaginatedBeats {
  items: Beat[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export async function getBeats(
  page = 1,
  pageSize = 10,
): Promise<PaginatedBeats> {
  const response = await apiClient.get<PaginatedBeats>("/beats/mine", {
    params: { page, pageSize },
  });
  return response.data;
}

export async function getBeatItems(page = 1, pageSize = 50): Promise<Beat[]> {
  return (await getBeats(page, pageSize)).items;
}

export async function getBeat(id: string): Promise<Beat> {
  const response = await apiClient.get<Beat>(`/beats/mine/${id}`);
  return response.data;
}

export async function getBeatFiles(id: string): Promise<BeatFile[]> {
  const response = await apiClient.get<BeatFile[]>(`/beats/${id}/files`);
  return response.data;
}

export async function attachBeatFile(
  id: string,
  payload: { assetId: string; role: BeatFile["role"]; label?: string },
) {
  const response = await apiClient.post<BeatFile>(
    `/beats/${id}/files`,
    payload,
  );
  return response.data;
}

export async function getLicensePresets(): Promise<LicensePreset[]> {
  const response = await apiClient.get<LicensePreset[]>(
    "/settings/license-presets",
  );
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
  freeDownloadMode?: "PERSONAL" | "COMMERCIAL";
  scheduledAt?: string | null;
  status: "DRAFT" | "PUBLISHED";
  licenses: Omit<BeatLicense, "id">[];
}): Promise<Beat> {
  const response = await apiClient.post<Beat>("/beats", payload);
  return response.data;
}

export async function updateBeatStatus(
  id: string,
  status: Beat["status"],
  scheduledAt?: string | null,
): Promise<Beat> {
  const response = await apiClient.patch<Beat>(`/beats/${id}/status`, {
    status,
    scheduledAt,
  });
  return response.data;
}

export async function updateBeat(
  id: string,
  payload: {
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
    freeDownloadMode?: "PERSONAL" | "COMMERCIAL";
    scheduledAt?: string | null;
    status?: Beat["status"];
    licenses?: Omit<BeatLicense, "id">[];
  },
): Promise<Beat> {
  const response = await apiClient.patch<Beat>(`/beats/${id}`, payload);
  return response.data;
}
