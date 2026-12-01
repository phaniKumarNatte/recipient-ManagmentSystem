import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecipientListPage from './RecipientListPage';
import { deleteRecipient, getRecipientTags, listRecipients } from '../api/recipients.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';
import type { Paginated } from '../types/api.types';
import type { Recipient } from '../types/recipient.types';

vi.mock('../api/recipients.api', () => ({
  listRecipients: vi.fn(),
  createRecipient: vi.fn(),
  getRecipientTags: vi.fn(),
  deleteRecipient: vi.fn(),
}));
const mockedList = vi.mocked(listRecipients);

function pageOf(items: Recipient[], page = 1, total = items.length, totalPages = 1): Paginated<Recipient> {
  return { items, page, limit: 10, total, totalPages };
}

describe('RecipientListPage', () => {
  beforeEach(() => {
    mockedList.mockReset();
    vi.mocked(deleteRecipient).mockReset();
    vi.mocked(getRecipientTags).mockResolvedValue(['newsletter', 'vip']);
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
    expect(mockedList).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2, limit: 10 }),
      expect.any(AbortSignal),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(mockedList).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 3 }),
      expect.any(AbortSignal),
    );
  });

  it('treats an invalid ?page value as page 1', async () => {
    mockedList.mockResolvedValue(pageOf(mockRecipients));
    renderWithProviders(<RecipientListPage />, { route: '/recipients?page=abc' });
    await screen.findByRole('link', { name: 'Ana Ruiz' });
    expect(mockedList).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1 }),
      expect.any(AbortSignal),
    );
  });

  describe('search', () => {
    it('searches once, after typing stops, and resets to page 1', async () => {
      mockedList.mockResolvedValue(pageOf(mockRecipients, 1, 25, 3));
      renderWithProviders(<RecipientListPage />, { route: '/recipients?page=3' });
      await screen.findByRole('link', { name: 'Ana Ruiz' });
      const callsBeforeTyping = mockedList.mock.calls.length;

      await userEvent.type(screen.getByLabelText('Search recipients'), 'ana');

      await waitFor(() =>
        expect(mockedList).toHaveBeenLastCalledWith(
          expect.objectContaining({ page: 1, limit: 10, search: 'ana' }),
          expect.any(AbortSignal),
        ),
      );
      // One request for "ana" — not one per keystroke ("a", "an", "ana").
      expect(mockedList.mock.calls.length - callsBeforeTyping).toBe(1);
    });

    it('reads the search from the URL on first load', async () => {
      mockedList.mockResolvedValue(pageOf(mockRecipients));
      renderWithProviders(<RecipientListPage />, { route: '/recipients?search=bo' });
      await screen.findByRole('link', { name: 'Ana Ruiz' });
      expect(screen.getByLabelText('Search recipients')).toHaveValue('bo');
      expect(mockedList).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'bo' }),
        expect.any(AbortSignal),
      );
    });

    it('aborts the previous request when a new one starts', async () => {
      const signals: AbortSignal[] = [];
      mockedList.mockImplementation((_query, signal) => {
        if (signal) signals.push(signal);
        return Promise.resolve(pageOf(mockRecipients));
      });
      renderWithProviders(<RecipientListPage />, { route: '/recipients' });
      await screen.findByRole('link', { name: 'Ana Ruiz' });

      await userEvent.type(screen.getByLabelText('Search recipients'), 'bo');
      await waitFor(() => expect(signals.length).toBeGreaterThanOrEqual(2));
      expect(signals[0]?.aborted).toBe(true);
    });

    it('shows a "no matching recipients" message for an empty search result', async () => {
      mockedList.mockResolvedValue(pageOf([]));
      renderWithProviders(<RecipientListPage />, { route: '/recipients?search=zzz' });
      expect(await screen.findByRole('heading', { name: 'No matching recipients' })).toBeInTheDocument();
    });
  });

  describe('filters', () => {
    it('loads the tag options and filters by tag, resetting to page 1', async () => {
      mockedList.mockResolvedValue(pageOf(mockRecipients, 2, 25, 3));
      renderWithProviders(<RecipientListPage />, { route: '/recipients?page=2' });
      await screen.findByRole('link', { name: 'Ana Ruiz' });

      await userEvent.selectOptions(await screen.findByLabelText('Tag'), 'vip');

      expect(mockedList).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, tag: 'vip' }),
        expect.any(AbortSignal),
      );
    });

    it('reads every filter from the URL on first load', async () => {
      mockedList.mockResolvedValue(pageOf(mockRecipients));
      renderWithProviders(<RecipientListPage />, {
        route: '/recipients?tag=vip&createdFrom=2026-01-01&createdTo=2026-01-31',
      });
      await screen.findByRole('link', { name: 'Ana Ruiz' });
      expect(mockedList).toHaveBeenLastCalledWith(
        expect.objectContaining({ tag: 'vip', createdFrom: '2026-01-01', createdTo: '2026-01-31' }),
        expect.any(AbortSignal),
      );
      expect(screen.getByLabelText('Created from')).toHaveValue('2026-01-01');
    });

    it('shows an error and does not send an impossible date range', async () => {
      mockedList.mockResolvedValue(pageOf(mockRecipients));
      renderWithProviders(<RecipientListPage />, {
        route: '/recipients?createdFrom=2026-02-01&createdTo=2026-01-01',
      });
      await screen.findByRole('link', { name: 'Ana Ruiz' });
      expect(screen.getByRole('alert')).toHaveTextContent(/must be on or before/i);
      expect(mockedList).toHaveBeenLastCalledWith(
        expect.objectContaining({ createdFrom: '', createdTo: '' }),
        expect.any(AbortSignal),
      );
    });

    it('clears the search and all filters', async () => {
      mockedList.mockResolvedValue(pageOf(mockRecipients));
      renderWithProviders(<RecipientListPage />, { route: '/recipients?search=ana&tag=vip&page=2' });
      await screen.findByRole('link', { name: 'Ana Ruiz' });

      await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

      expect(screen.getByLabelText('Search recipients')).toHaveValue('');
      expect(mockedList).toHaveBeenLastCalledWith(
        { page: 1, limit: 10, search: '', tag: '', createdFrom: '', createdTo: '' },
        expect.any(AbortSignal),
      );
    });
  });

  describe('delete', () => {
    it('deletes a row after confirmation and reloads the list', async () => {
      mockedList.mockResolvedValue(pageOf(mockRecipients));
      vi.mocked(deleteRecipient).mockResolvedValue(undefined);
      renderWithProviders(<RecipientListPage />, { route: '/recipients' });
      await screen.findByRole('link', { name: 'Ana Ruiz' });
      const callsBefore = mockedList.mock.calls.length;

      await userEvent.click(screen.getByRole('button', { name: 'Delete Ana Ruiz' }));
      await userEvent.click(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }),
      );

      await waitFor(() => expect(mockedList.mock.calls.length).toBe(callsBefore + 1));
      expect(vi.mocked(deleteRecipient)).toHaveBeenCalledWith('r1');
    });

    it('goes back one page after deleting the only row on the last page', async () => {
      mockedList.mockResolvedValue(pageOf([mockRecipients[0]!], 3, 21, 3));
      vi.mocked(deleteRecipient).mockResolvedValue(undefined);
      renderWithProviders(<RecipientListPage />, { route: '/recipients?page=3' });
      await screen.findByRole('link', { name: 'Ana Ruiz' });

      await userEvent.click(screen.getByRole('button', { name: 'Delete Ana Ruiz' }));
      await userEvent.click(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }),
      );

      await waitFor(() =>
        expect(mockedList).toHaveBeenLastCalledWith(
          expect.objectContaining({ page: 2 }),
          expect.any(AbortSignal),
        ),
      );
    });
  });
});
