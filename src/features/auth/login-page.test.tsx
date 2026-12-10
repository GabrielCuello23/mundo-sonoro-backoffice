// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '@/providers/language-provider';
import { useAuthStore } from '@/stores/auth-store';
import { LoginPage } from './login-page';

const post = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiClient: { post, defaults: { baseURL: '/api/v1' } } }));
afterEach(() => { cleanup(); post.mockReset(); useAuthStore.setState({ isAuthenticated: false, user: null }); });

it('opens quick access on the tenth welcome click and submits email and PIN', async () => {
  const user = userEvent.setup();
  post.mockResolvedValue({ data: { user: { id: '1', email: 'admin@example.test', displayName: 'Admin', role: 'ADMIN', emailVerified: true } } });
  render(<LanguageProvider><MemoryRouter><LoginPage /></MemoryRouter></LanguageProvider>);
  const title = screen.getByRole('button', { name: 'Bienvenido de nuevo' });
  for (let click = 0; click < 9; click += 1) await user.click(title);
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(title);
  const dialog = screen.getByRole('dialog', { name: 'Acceso rápido de administración' });
  await user.type(within(dialog).getByLabelText('Email'), 'admin@example.test');
  await user.type(within(dialog).getByLabelText('PIN de administración'), 'test42');
  await user.click(within(dialog).getByRole('button', { name: 'Ingresar al backoffice' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/login/admin-quick', { email: 'admin@example.test', pin: 'TEST42' }));
});
