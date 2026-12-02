import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppRoutes from '../routes/AppRoutes';
import { renderWithProviders } from './renderWithProviders';
import { login, getMe } from '../api/auth.api';
import { getRecipient, getRecipientTags, listRecipients } from '../api/recipients.api';
import { listDeliveries } from '../api/deliveries.api';
import { getConsents } from '../api/consents.api';
import { mockRecipients } from '../mocks/recipients.mock';

vi.mock('../api/auth.api', () => ({ login: vi.fn(), getMe: vi.fn() }));
vi.mock('../api/recipients.api', () => ({
  listRecipients: vi.fn(),
  getRecipient: vi.fn(),
  getRecipientTags: vi.fn(),
  deleteRecipient: vi.fn(),
}));
vi.mock('../api/deliveries.api', () => ({ listDeliveries: vi.fn() }));
vi.mock('../api/consents.api', () => ({ getConsents: vi.fn(), setConsent: vi.fn() }));

/*
 * Frontend integration test (Step 226): the REAL routes, layout, context and pages working
 * together. Only the network layer (api/*.api.ts) is mocked.
 */
describe('App flow: login → recipients → details', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getMe).mockReset();
    vi.mocked(login).mockResolvedValue({
      token: 'jwt',
      user: { id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'admin' },
    });
    vi.mocked(listRecipients).mockResolvedValue({ items: mockRecipients, page: 1, limit: 10, total: 5, totalPages: 1 });
    vi.mocked(getRecipientTags).mockResolvedValue(['newsletter', 'vip']);
    vi.mocked(getRecipient).mockResolvedValue(mockRecipients[0]!);
    vi.mocked(listDeliveries).mockResolvedValue({ items: [], page: 1, limit: 10, total: 0, totalPages: 0 });
    vi.mocked(getConsents).mockResolvedValue({ email: true, sms: false });
  });

  it('takes a user from the login page to a recipient’s details', async () => {
    renderWithProviders(<AppRoutes />, { route: '/recipients', auth: 'real' });

    // Not logged in → redirected to login
    await userEvent.type(await screen.findByLabelText('Email'), 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Admin@12345');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    // Back on the page we originally wanted (state.from)
    expect(await screen.findByRole('heading', { name: 'Recipients' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getByRole('link', { name: 'Recipients' })).toHaveAttribute('aria-current', 'page');

    // Open a recipient
    await userEvent.click(await screen.findByRole('link', { name: 'Ana Ruiz' }));
    expect(await screen.findByRole('heading', { name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(await screen.findByRole('switch', { name: /sms — opted out/i })).not.toBeChecked();
    expect(screen.getByText('No messages have been sent to this recipient yet.')).toBeInTheDocument();
  });
});
