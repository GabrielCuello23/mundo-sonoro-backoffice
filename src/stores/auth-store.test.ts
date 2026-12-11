import { afterEach, expect, it } from 'vitest';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from './auth-store';

afterEach(() => useAuthStore.getState().signOut());

it('removes private queries on logout and on direct account changes', async () => {
  const first = { id: 'a', email: 'a@example.test', name: 'A', role: 'producer' as const };
  const second = { ...first, id: 'b', email: 'b@example.test' };
  useAuthStore.getState().signIn(first);
  queryClient.setQueryData(['producer-dashboard'], { account: 'a' });
  useAuthStore.getState().signOut();
  expect(queryClient.getQueryData(['producer-dashboard'])).toBeUndefined();
  useAuthStore.getState().signIn(first);
  queryClient.setQueryData(['producer-dashboard'], { account: 'a' });
  useAuthStore.getState().signIn(second);
  expect(await queryClient.fetchQuery({ queryKey: ['producer-dashboard'], queryFn: async () => ({ account: 'b' }) })).toEqual({ account: 'b' });
});
