import { apiErrorMessage } from '@/lib/api-error';
import { translateRuntime } from '@/lib/runtime-translations';
import type { User, UserRole } from '@/types';
import { capitalizeFirstLetter } from '@/lib/utils';

export interface ApiUser {
  id: string;
  email: string;
  username?: string | null;
  displayName: string;
  storeName?: string | null;
  bio?: string | null;
  role: string;
  emailVerified: boolean;
  avatarUrl?: string | null;
  musicPreferences?: string[];
  surpriseMe?: boolean;
}

export function mapApiUser(user: ApiUser): User {
  const role = user.role.toUpperCase();
  const normalizedRole: UserRole = role === 'SUPERADMIN'
    ? 'superadmin'
    : role === 'ADMIN' ? 'admin' : role === 'STAFF'
      ? 'staff'
      : role === 'PRODUCER'
        ? 'producer'
        : 'buyer';
  return { id: user.id, name: capitalizeFirstLetter(user.displayName), email: user.email, role: normalizedRole, username: user.username, storeName: user.storeName, bio: user.bio, avatar: user.avatarUrl ?? undefined, emailVerified: user.emailVerified, musicPreferences: user.musicPreferences ?? [], surpriseMe: user.surpriseMe ?? false };
}

export function getApiErrorMessage(error: unknown): string {
  const candidate = error as { response?: { status?: number; data?: object } };
  return apiErrorMessage({ ...candidate.response?.data, statusCode: candidate.response?.status }, translateRuntime);
}
