import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import RecipientDetailsPage from './RecipientDetailsPage';
import { getRecipient } from '../api/recipients.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';

vi.mock('../api/recipients.api', () => ({ getRecipient: vi.fn() }));
const mockedGet = vi.mocked(getRecipient);
const ana = mockRecipients[0]!;

function renderDetails(id = ana.id) {
  renderWithProviders(
    <Routes>
      <Route path="/recipients/:id" element={<RecipientDetailsPage />} />
    </Routes>,
    { route: `/recipients/${id}` },
  );
}

describe('RecipientDetailsPage', () => {
  beforeEach(() => {
    mockedGet.mockReset();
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
});
