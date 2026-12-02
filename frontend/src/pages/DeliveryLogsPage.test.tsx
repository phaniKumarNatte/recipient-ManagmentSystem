import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DeliveryLogsPage from './DeliveryLogsPage';
import { listDeliveries } from '../api/deliveries.api';
import { renderWithProviders } from '../test/renderWithProviders';
import type { DeliveryLog } from '../types/delivery.types';

vi.mock('../api/deliveries.api', () => ({ listDeliveries: vi.fn() }));
const mockedList = vi.mocked(listDeliveries);

const logs: DeliveryLog[] = [
  {
    id: 'd2',
    recipientId: 'r2',
    recipientName: 'Bo Chen',
    channel: 'sms',
    message: 'Sale today',
    status: 'failed',
    error: 'Recipient has no phone number',
    createdAt: '2026-01-10T10:00:00.000Z',
  },
  {
    id: 'd1',
    recipientId: 'r1',
    recipientName: 'Ana Ruiz',
    channel: 'email',
    message: 'Welcome!',
    status: 'sent',
    messageId: 'email_1',
    createdAt: '2026-01-09T10:00:00.000Z',
  },
];

describe('DeliveryLogsPage', () => {
  beforeEach(() => {
    mockedList.mockReset();
    mockedList.mockResolvedValue({ items: logs, page: 1, limit: 20, total: 2, totalPages: 1 });
  });

  it('shows each send attempt with its status and details', async () => {
    renderWithProviders(<DeliveryLogsPage />, { route: '/deliveries' });

    expect(await screen.findByRole('link', { name: 'Bo Chen' })).toHaveAttribute('href', '/recipients/r2');
    expect(screen.getByText('Recipient has no phone number')).toBeInTheDocument();
    expect(screen.getByText('email_1')).toBeInTheDocument();
    expect(screen.getByText('2 send attempts')).toBeInTheDocument();
  });

  it('filters by channel and status', async () => {
    renderWithProviders(<DeliveryLogsPage />, { route: '/deliveries' });
    await screen.findByRole('link', { name: 'Bo Chen' });

    await userEvent.selectOptions(screen.getByLabelText('Channel'), 'sms');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'failed');

    expect(mockedList).toHaveBeenLastCalledWith(
      { page: 1, limit: 20, channel: 'sms', status: 'failed' },
      expect.any(AbortSignal),
    );
  });

  it('ignores unknown filter values in the URL', async () => {
    renderWithProviders(<DeliveryLogsPage />, { route: '/deliveries?channel=fax&status=lost' });
    await screen.findByRole('link', { name: 'Bo Chen' });
    expect(mockedList).toHaveBeenLastCalledWith(
      { page: 1, limit: 20, channel: '', status: '' },
      expect.any(AbortSignal),
    );
  });

  it('shows an empty state', async () => {
    mockedList.mockResolvedValue({ items: [], page: 1, limit: 20, total: 0, totalPages: 0 });
    renderWithProviders(<DeliveryLogsPage />, { route: '/deliveries' });
    expect(await screen.findByRole('heading', { name: 'No delivery logs' })).toBeInTheDocument();
  });
});
