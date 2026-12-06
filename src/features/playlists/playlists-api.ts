import { apiClient } from '@/lib/api-client';

export interface PlaylistBeat {
  id: string;
  title: string;
  genre: string | null;
  mood: string | null;
  bpm: number | null;
  audio: { audioUrl: string } | null;
  producer?: { displayName: string; username: string; avatarUrl?: string | null };
}

export interface Playlist {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  isPublic: boolean;
  items: Array<{ id: string; sortOrder: number; beat: PlaylistBeat }>;
}

export async function getPlaylists() {
  return (await apiClient.get<Playlist[]>('/playlists')).data;
}

export async function createPlaylist(name: string, description?: string) {
  return (await apiClient.post<Playlist>('/playlists', { name, description: description || undefined })).data;
}

export async function updatePlaylist(playlistId: string, payload: { name?: string; description?: string | null; isPublic?: boolean }) {
  return (await apiClient.patch<Playlist>(`/playlists/${playlistId}`, payload)).data;
}

export async function addBeatToPlaylist(playlistId: string, beatId: string) {
  return (await apiClient.post<Playlist>(`/playlists/${playlistId}/items`, { beatId })).data;
}

export async function removeBeatFromPlaylist(playlistId: string, beatId: string) {
  return (await apiClient.delete<Playlist>(`/playlists/${playlistId}/items/${beatId}`)).data;
}

export async function reorderPlaylist(playlistId: string, beatIds: string[]) {
  return (await apiClient.patch<Playlist>(`/playlists/${playlistId}/items/reorder`, { beatIds })).data;
}

export async function getRecommendations(params: { genre?: string; sort: 'popular' | 'recent'; surprise?: boolean }) {
  const response = await apiClient.get<{ items: PlaylistBeat[]; preferences: string[]; surpriseMe: boolean }>('/playlists/recommendations', {
    params: { genre: params.genre && params.genre !== 'Todos' ? params.genre : undefined, sort: params.sort, surprise: params.surprise ? 'true' : undefined },
  });
  return response.data;
}
