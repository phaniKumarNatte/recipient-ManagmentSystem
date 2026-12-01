import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecipientListPage from './RecipientListPage';
import { listRecipients } from '../api/recipients.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';

vi.mock('../api/recipients.api', () => ({ listRecipients: vi.fn(), createRecipient: vi.fn() }));
const mockedList = vi.mocked(listRecipients);

describe('RecipientListPage', () => {
  beforeEach(() => {
    mockedList.mockReset();
  });

  it('shows a loading state, then the recipients from the API', async () => {
    mockedList.mockResolvedValue(mockRecipients);
    renderWithProviders(<RecipientListPage />, { route: '/recipients' });

    expect(screen.getByRole('status')).toHaveTextContent('Loading recipients…');
    expect(await screen.findByRole('link', { name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(screen.getByText(`${mockRecipients.length} recipients`)).toBeInTheDocument();
  });

  it('shows the empty state when the API returns no recipients', async () => {
    mockedList.mockResolvedValue([]);
    renderWithProviders(<RecipientListPage />, { route: '/recipients' });
    expect(await screen.findByRole('heading', { name: 'No recipients yet' })).toBeInTheDocument();
  });

  it('shows an error and loads again when "Try again" is clicked', async () => {
    mockedList.mockRejectedValueOnce(makeApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    mockedList.mockResolvedValueOnce(mockRecipients);
    renderWithProviders(<RecipientListPage />, { route: '/recipients' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(mockedList).toHaveBeenCalledTimes(2);
  });
});
