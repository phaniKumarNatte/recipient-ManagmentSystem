import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecipientListPage from './RecipientListPage';
import { listRecipients } from '../api/recipients.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';
import type { Paginated } from '../types/api.types';
import type { Recipient } from '../types/recipient.types';

vi.mock('../api/recipients.api', () => ({ listRecipients: vi.fn(), createRecipient: vi.fn() }));
const mockedList = vi.mocked(listRecipients);

function pageOf(items: Recipient[], page = 1, total = items.length, totalPages = 1): Paginated<Recipient> {
  return { items, page, limit: 10, total, totalPages };
}

describe('RecipientListPage', () => {
  beforeEach(() => {
    mockedList.mockReset();
  });

  it('shows a loading state, then the recipients from the API', async () => {
    mockedList.mockResolvedValue(pageOf(mockRecipients));
    renderWithProviders(<RecipientListPage />, { route: '/recipients' });

    expect(screen.getByRole('status')).toHaveTextContent('Loading recipients…');
    expect(await screen.findByRole('link', { name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(screen.getByText(`${mockRecipients.length} recipients`)).toBeInTheDocument();
  });

  it('shows the empty state when the API returns no recipients', async () => {
    mockedList.mockResolvedValue(pageOf([]));
    renderWithProviders(<RecipientListPage />, { route: '/recipients' });
    expect(await screen.findByRole('heading', { name: 'No recipients yet' })).toBeInTheDocument();
  });

  it('shows an error and loads again when "Try again" is clicked', async () => {
    mockedList.mockRejectedValueOnce(makeApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    mockedList.mockResolvedValueOnce(pageOf(mockRecipients));
    renderWithProviders(<RecipientListPage />, { route: '/recipients' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'Ana Ruiz' })).toBeInTheDocument();
    expect(mockedList).toHaveBeenCalledTimes(2);
  });

  it('reads the page from the URL and requests the next page when Next is clicked', async () => {
    mockedList.mockResolvedValue(pageOf(mockRecipients, 2, 25, 3));
    renderWithProviders(<RecipientListPage />, { route: '/recipients?page=2' });

    await screen.findByRole('link', { name: 'Ana Ruiz' });
    expect(mockedList).toHaveBeenLastCalledWith({ page: 2, limit: 10 });

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(mockedList).toHaveBeenLastCalledWith({ page: 3, limit: 10 });
  });

  it('treats an invalid ?page value as page 1', async () => {
    mockedList.mockResolvedValue(pageOf(mockRecipients));
    renderWithProviders(<RecipientListPage />, { route: '/recipients?page=abc' });
    await screen.findByRole('link', { name: 'Ana Ruiz' });
    expect(mockedList).toHaveBeenLastCalledWith({ page: 1, limit: 10 });
  });
});
