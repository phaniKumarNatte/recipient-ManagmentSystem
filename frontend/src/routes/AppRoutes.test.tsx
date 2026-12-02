import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppRoutes from './AppRoutes';
import { getMe } from '../api/auth.api';
import { renderWithProviders } from '../test/renderWithProviders';

vi.mock('../api/auth.api', () => ({ login: vi.fn(), getMe: vi.fn() }));
const mockedGetMe = vi.mocked(getMe);

const adminUser = { id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'admin' } as const;

describe('Protected routes and session restore', () => {
  beforeEach(() => {
    mockedGetMe.mockReset();
    localStorage.clear();
  });

  it('redirects an anonymous user from / to the login page', async () => {
    renderWithProviders(<AppRoutes />, { route: '/', auth: 'real' });
    expect(
      await screen.findByRole('heading', { name: /sign in to recipient manager/i }),
    ).toBeInTheDocument();
  });

  it('restores the session from the stored token after a reload', async () => {
    localStorage.setItem('rms_token', 'stored-token');
    mockedGetMe.mockResolvedValue(adminUser);

    renderWithProviders(<AppRoutes />, { route: '/', auth: 'real' });

    expect(await screen.findByRole('heading', { name: /dashboard/i })).toBeInTheDocument();
    expect(mockedGetMe).toHaveBeenCalledTimes(1);
  });

  it('logs out and returns to login when the stored token is rejected', async () => {
    localStorage.setItem('rms_token', 'expired-token');
    mockedGetMe.mockRejectedValue(new Error('401'));

    renderWithProviders(<AppRoutes />, { route: '/', auth: 'real' });

    expect(
      await screen.findByRole('heading', { name: /sign in to recipient manager/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem('rms_token')).toBeNull();
  });

  it('redirects a logged-in user away from /login', async () => {
    localStorage.setItem('rms_token', 'stored-token');
    mockedGetMe.mockResolvedValue(adminUser);

    renderWithProviders(<AppRoutes />, { route: '/login', auth: 'real' });

    expect(await screen.findByRole('heading', { name: /dashboard/i })).toBeInTheDocument();
  });

  it('logs out: clears the token and shows the login page', async () => {
    localStorage.setItem('rms_token', 'stored-token');
    mockedGetMe.mockResolvedValue(adminUser);
    renderWithProviders(<AppRoutes />, { route: '/', auth: 'real' });

    await userEvent.click(await screen.findByRole('button', { name: /log out/i }));

    expect(
      await screen.findByRole('heading', { name: /sign in to recipient manager/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem('rms_token')).toBeNull();
  });
});
