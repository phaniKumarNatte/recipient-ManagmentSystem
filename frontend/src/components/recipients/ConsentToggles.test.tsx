import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConsentToggles from './ConsentToggles';
import { getConsents, setConsent } from '../../api/consents.api';
import { renderWithProviders } from '../../test/renderWithProviders';
import { makeApiError } from '../../test/axiosError';

vi.mock('../../api/consents.api', () => ({ getConsents: vi.fn(), setConsent: vi.fn() }));
const mockedGet = vi.mocked(getConsents);
const mockedSet = vi.mocked(setConsent);

describe('ConsentToggles', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedSet.mockReset();
    mockedGet.mockResolvedValue({ email: true, sms: true });
  });

  it('shows the current consent per channel', async () => {
    renderWithProviders(<ConsentToggles recipientId="r1" canEdit />);
    expect(await screen.findByRole('switch', { name: /email — opted in/i })).toBeChecked();
    expect(screen.getByRole('switch', { name: /sms — opted in/i })).toBeChecked();
  });

  it('turns a channel off and saves it', async () => {
    mockedSet.mockResolvedValue({ email: true, sms: false });
    renderWithProviders(<ConsentToggles recipientId="r1" canEdit />);

    await userEvent.click(await screen.findByRole('switch', { name: /sms/i }));

    expect(mockedSet).toHaveBeenCalledWith('r1', 'sms', false);
    expect(await screen.findByRole('switch', { name: /sms — opted out/i })).not.toBeChecked();
    expect(screen.getByText('SMS disabled for this recipient.')).toBeInTheDocument();
  });

  it('rolls back the switch and shows an error when saving fails', async () => {
    mockedSet.mockRejectedValue(makeApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    renderWithProviders(<ConsentToggles recipientId="r1" canEdit />);

    await userEvent.click(await screen.findByRole('switch', { name: /email/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('switch', { name: /email — opted in/i })).toBeChecked();
  });

  it('is read-only when the user cannot edit', async () => {
    renderWithProviders(<ConsentToggles recipientId="r1" canEdit={false} />);
    expect(await screen.findByRole('switch', { name: /email/i })).toBeDisabled();
    expect(screen.getByText('Only administrators can change consent.')).toBeInTheDocument();
  });
});
