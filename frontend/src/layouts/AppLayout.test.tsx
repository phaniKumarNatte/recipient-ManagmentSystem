import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppRoutes from '../routes/AppRoutes';
import { getMe } from '../api/auth.api';
import { renderWithProviders } from '../test/renderWithProviders';

vi.mock('../api/auth.api', () => ({ login: vi.fn(), getMe: vi.fn() }));

describe('AppLayout', () => {
  beforeEach(() => {
    localStorage.setItem('rms_token', 'stored-token');
    vi.mocked(getMe).mockResolvedValue({
      id: 'u1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
    });
  });

  it('shows the navigation links and marks the current page as active', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    const nav = await screen.findByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getByRole('link', { name: 'Recipients' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows the user name and role in the header', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    expect(await screen.findByText('Admin User')).toBeInTheDocument();
    expect(screen.getByText('admin')).toBeInTheDocument();
  });

  it('opens and closes the mobile menu', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    await userEvent.click(await screen.findByRole('button', { name: 'Open menu' }));
    expect(screen.getAllByRole('navigation', { name: 'Main navigation' })).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(screen.getAllByRole('navigation', { name: 'Main navigation' })).toHaveLength(1);
  });

  it('shows the 404 page for an unknown URL inside the layout', async () => {
    renderWithProviders(<AppRoutes />, { route: '/does-not-exist' });
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
  });
});
