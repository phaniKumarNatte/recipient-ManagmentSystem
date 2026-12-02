import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import RecipientDetailsPage from './RecipientDetailsPage';
import { deleteRecipient, getRecipient } from '../api/recipients.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';
import { listDeliveries } from '../api/deliveries.api';

vi.mock('../api/recipients.api', () => ({ getRecipient: vi.fn(), deleteRecipient: vi.fn() }));
vi.mock('../api/deliveries.api', () => ({ listDeliveries: vi.fn() }));
vi.mock('../api/consents.api', () => ({
  getConsents: vi.fn(() => Promise.resolve({ email: true, sms: true })),
  setConsent: vi.fn(),
}));
const mockedGet = vi.mocked(getRecipient);
const ana = mockRecipients[0]!;

function renderDetails(id = ana.id) {
  renderWithProviders(
    <Routes>
      <Route path="/recipients/:id" element={<RecipientDetailsPage />} />
      <Route path="/recipients" element={<h1>Recipient list</h1>} />
    </Routes>,
    { route: `/recipients/${id}` },
  );
}

describe('RecipientDetailsPage', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    vi.mocked(deleteRecipient).mockReset();
    vi.mocked(listDeliveries).mockResolvedValue({
      items: [
        {
          id: 'd1',
          recipientId: 'r1',
          recipientName: 'Ana Ruiz',
          channel: 'email',
          message: 'Welcome!',
          status: 'sent',
          messageId: 'email_1',
          createdAt: '2026-01-10T10:00:00.000Z',
        },
      ],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
  });

  it('loads the recipient for the id in the URL and shows its details', async () => {
    mockedGet.mockResolvedValue(ana);
    renderDetails();
    expect(screen.getByRole('status')).toHaveTextContent('Loading recipient…');
    expect(await screen.findByRole('heading', { name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(screen.getByText('+15551234567')).toBeInTheDocument();
    expect(mockedGet).toHaveBeenCalledWith('r1', expect.any(AbortSignal));
  });

  it('shows "not found" for a 404', async () => {
    mockedGet.mockRejectedValue(makeApiError(404, 'NOT_FOUND', 'Recipient not found'));
    renderDetails('missing');
    expect(await screen.findByRole('heading', { name: 'Recipient not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to recipients' })).toHaveAttribute('href', '/recipients');
  });

  it('shows an error with a retry button for other failures', async () => {
    mockedGet.mockRejectedValueOnce(makeApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    mockedGet.mockResolvedValueOnce(ana);
    renderDetails();

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Ana Ruiz' })).toBeInTheDocument();
  });

  it('asks for confirmation, soft-deletes and returns to the list', async () => {
    mockedGet.mockResolvedValue(ana);
    vi.mocked(deleteRecipient).mockResolvedValue(undefined);
    renderDetails();
    await screen.findByRole('heading', { name: 'Ana Ruiz' });

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete recipient?' });
    expect(dialog).toHaveTextContent('Ana Ruiz will be removed');
    expect(vi.mocked(deleteRecipient)).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('heading', { name: 'Recipient list' })).toBeInTheDocument();
    expect(vi.mocked(deleteRecipient)).toHaveBeenCalledWith('r1');
    expect(screen.getByText('Recipient Ana Ruiz was deleted.')).toBeInTheDocument();
  });

  it('closes the dialog without deleting when Cancel is clicked', async () => {
    mockedGet.mockResolvedValue(ana);
    renderDetails();
    await screen.findByRole('heading', { name: 'Ana Ruiz' });

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(vi.mocked(deleteRecipient)).not.toHaveBeenCalled();
  });

  it('shows the delivery history of the recipient', async () => {
    mockedGet.mockResolvedValue(ana);
    renderDetails();
    expect(await screen.findByText('Welcome!')).toBeInTheDocument();
    expect(vi.mocked(listDeliveries)).toHaveBeenCalledWith(
      expect.objectContaining({ recipientId: 'r1', page: 1 }),
      expect.any(AbortSignal),
    );
  });
});
