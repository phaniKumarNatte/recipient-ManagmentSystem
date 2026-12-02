import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import AppRoutes from './AppRoutes';
import { getRecipient, getRecipientTags, listRecipients } from '../api/recipients.api';
import { listDeliveries } from '../api/deliveries.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders, testAdmin, testViewer } from '../test/renderWithProviders';

vi.mock('../api/recipients.api', () => ({
  listRecipients: vi.fn(),
  getRecipient: vi.fn(),
  getRecipientTags: vi.fn(),
  deleteRecipient: vi.fn(),
}));
vi.mock('../api/deliveries.api', () => ({ listDeliveries: vi.fn() }));
vi.mock('../api/consents.api', () => ({
  getConsents: vi.fn(() => Promise.resolve({ email: true, sms: true })),
  setConsent: vi.fn(),
}));

describe('Role-aware UI (Step 212)', () => {
  beforeEach(() => {
    vi.mocked(listRecipients).mockResolvedValue({ items: mockRecipients, page: 1, limit: 10, total: 5, totalPages: 1 });
    vi.mocked(getRecipient).mockResolvedValue(mockRecipients[0]!);
    vi.mocked(getRecipientTags).mockResolvedValue([]);
    vi.mocked(listDeliveries).mockResolvedValue({ items: [], page: 1, limit: 10, total: 0, totalPages: 0 });
  });

  describe('as a viewer', () => {
    it('hides Import and Send message in the navigation', async () => {
      renderWithProviders(<AppRoutes />, { route: '/', auth: testViewer });
      const nav = await screen.findByRole('navigation', { name: 'Main navigation' });
      expect(within(nav).queryByRole('link', { name: 'Import' })).not.toBeInTheDocument();
      expect(within(nav).queryByRole('link', { name: 'Send message' })).not.toBeInTheDocument();
      expect(within(nav).getByRole('link', { name: 'Recipients' })).toBeInTheDocument();
    });

    it('shows the recipient list without "New recipient" or Delete buttons', async () => {
      renderWithProviders(<AppRoutes />, { route: '/recipients', auth: testViewer });
      await screen.findByRole('link', { name: 'Ana Ruiz' });
      expect(screen.queryByRole('link', { name: 'New recipient' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    });

    it('shows recipient details without Edit or Delete', async () => {
      renderWithProviders(<AppRoutes />, { route: '/recipients/r1', auth: testViewer });
      await screen.findByRole('heading', { name: 'Ana Ruiz' });
      expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it.each(['/import', '/messages/send', '/recipients/new', '/recipients/r1/edit'])(
      'blocks %s with a friendly message',
      async (route) => {
        renderWithProviders(<AppRoutes />, { route, auth: testViewer });
        expect(
          await screen.findByRole('heading', { name: "You don't have access to this page" }),
        ).toBeInTheDocument();
      },
    );
  });

  describe('as an admin', () => {
    it('shows every action', async () => {
      renderWithProviders(<AppRoutes />, { route: '/recipients', auth: testAdmin });
      await screen.findByRole('link', { name: 'Ana Ruiz' });
      expect(screen.getByRole('link', { name: 'New recipient' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Delete Ana Ruiz' })).toBeInTheDocument();
    });
  });
});
