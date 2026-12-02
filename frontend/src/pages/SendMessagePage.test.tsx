import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SendMessagePage from './SendMessagePage';
import { listRecipients } from '../api/recipients.api';
import { sendMessage } from '../api/messages.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders } from '../test/renderWithProviders';

vi.mock('../api/recipients.api', () => ({ listRecipients: vi.fn() }));
vi.mock('../api/messages.api', () => ({ sendMessage: vi.fn() }));
const mockedList = vi.mocked(listRecipients);
const mockedSend = vi.mocked(sendMessage);

describe('SendMessagePage', () => {
  beforeEach(() => {
    mockedList.mockReset();
    mockedSend.mockReset();
    mockedList.mockResolvedValue({ items: mockRecipients, page: 1, limit: 50, total: 5, totalPages: 1 });
  });

  it('keeps Send disabled until a recipient is selected and a message is typed', async () => {
    renderWithProviders(<SendMessagePage />);
    await screen.findByText('Ana Ruiz');
    const send = screen.getByRole('button', { name: /send to 0 recipients/i });
    expect(send).toBeDisabled();

    await userEvent.click(screen.getByRole('checkbox', { name: /ana ruiz/i }));
    expect(screen.getByRole('button', { name: /send to 1 recipient$/i })).toBeDisabled();

    await userEvent.type(screen.getByLabelText('3. Message'), 'Hello');
    expect(screen.getByRole('button', { name: /send to 1 recipient$/i })).toBeEnabled();
  });

  it('shows the SMS segment count when SMS is chosen', async () => {
    renderWithProviders(<SendMessagePage />);
    await screen.findByText('Ana Ruiz');
    await userEvent.click(screen.getByRole('radio', { name: 'SMS' }));
    await userEvent.type(screen.getByLabelText('3. Message'), 'Hi');
    expect(screen.getByText(/2 \/ 1000 characters · 1 SMS segment$/)).toBeInTheDocument();
  });

  it('sends to the selected recipients and shows a result per recipient', async () => {
    mockedSend.mockResolvedValue([
      { recipientId: 'r1', status: 'sent', messageId: 'sms_1' },
      { recipientId: 'r2', status: 'failed', error: 'Recipient has no phone number' },
    ]);
    renderWithProviders(<SendMessagePage />);
    await screen.findByText('Ana Ruiz');

    await userEvent.click(screen.getByRole('checkbox', { name: /ana ruiz/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /bo chen/i }));
    await userEvent.click(screen.getByRole('radio', { name: 'SMS' }));
    await userEvent.type(screen.getByLabelText('3. Message'), 'Sale today!');
    await userEvent.click(screen.getByRole('button', { name: /send to 2 recipients/i }));

    expect(mockedSend).toHaveBeenCalledWith({ recipientIds: ['r1', 'r2'], channel: 'sms', message: 'Sale today!' });
    const results = await screen.findByRole('region', { name: 'Send results' });
    expect(within(results).getByText('1 sent, 1 failed, 0 skipped.')).toBeInTheDocument();
    expect(within(results).getByText('Recipient has no phone number')).toBeInTheDocument();
  });

  it('"Select all shown" selects every visible recipient', async () => {
    renderWithProviders(<SendMessagePage />);
    await screen.findByText('Ana Ruiz');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all shown' }));
    expect(screen.getByText(`1. Recipients (${mockRecipients.length} selected)`)).toBeInTheDocument();
  });
});
