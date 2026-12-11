import { queryClient } from '@/lib/query-client';
import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  signIn: (user: User) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  signIn: (user) => {
    if (get().user?.id !== user.id || get().user?.role !== user.role) queryClient.clear();
    set({ user, isAuthenticated: true });
  },
  signOut: () => {
    queryClient.clear();
    set({ user: null, isAuthenticated: false });
  },
}));
