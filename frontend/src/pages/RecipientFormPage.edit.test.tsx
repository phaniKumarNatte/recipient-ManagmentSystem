import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import RecipientFormPage from './RecipientFormPage';
import { getRecipient, updateRecipient } from '../api/recipients.api';
import { mockRecipients } from '../mocks/recipients.mock';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';

vi.mock('../api/recipients.api', () => ({
  createRecipient: vi.fn(),
  getRecipient: vi.fn(),
  updateRecipient: vi.fn(),
}));
const mockedGet = vi.mocked(getRecipient);
const mockedUpdate = vi.mocked(updateRecipient);
const ana = mockRecipients[0]!;

function renderEditPage() {
  renderWithProviders(
    <Routes>
      <Route path="/recipients/:id/edit" element={<RecipientFormPage />} />
      <Route path="/recipients/:id" element={<h1>Details page</h1>} />
    </Routes>,
    { route: `/recipients/${ana.id}/edit` },
  );
}

describe('RecipientFormPage in edit mode', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedUpdate.mockReset();
    mockedGet.mockResolvedValue(ana);
  });

  it('loads the recipient and pre-fills the form', async () => {
    renderEditPage();
    expect(await screen.findByRole('heading', { name: 'Edit recipient' })).toBeInTheDocument();
    expect(await screen.findByDisplayValue('Ana Ruiz')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone')).toHaveValue('+15551234567');
    expect(screen.getByText('vip')).toBeInTheDocument();
  });

  it('keeps "Save changes" disabled until something changes', async () => {
    renderEditPage();
    await screen.findByDisplayValue('Ana Ruiz');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('sends only the changed fields and goes back to the details page', async () => {
    mockedUpdate.mockResolvedValue({ ...ana, name: 'Ana R. Ruiz' });
    renderEditPage();
    const name = await screen.findByDisplayValue('Ana Ruiz');

    await userEvent.clear(name);
    await userEvent.type(name, 'Ana R. Ruiz');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: 'Details page' })).toBeInTheDocument();
    expect(mockedUpdate).toHaveBeenCalledWith('r1', { name: 'Ana R. Ruiz' });
    expect(screen.getByText('Recipient Ana R. Ruiz was updated.')).toBeInTheDocument();
  });

  it('sends an empty phone when the user clears it', async () => {
    mockedUpdate.mockResolvedValue({ ...ana, phone: undefined });
    renderEditPage();
    await screen.findByDisplayValue('Ana Ruiz');

    await userEvent.clear(screen.getByLabelText('Phone'));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await screen.findByRole('heading', { name: 'Details page' });
    expect(mockedUpdate).toHaveBeenCalledWith('r1', { phone: '' });
  });

  it('shows a duplicate email error from the server under the email field', async () => {
    mockedUpdate.mockRejectedValue(
      makeApiError(409, 'DUPLICATE_EMAIL', 'A recipient with this email already exists'),
    );
    renderEditPage();
    await screen.findByDisplayValue('Ana Ruiz');
    const email = screen.getByLabelText('Email *');

    await userEvent.clear(email);
    await userEvent.type(email, 'bo@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('A recipient with this email already exists')).toBeInTheDocument();
  });

  it('shows "not found" when the recipient does not exist', async () => {
    mockedGet.mockRejectedValue(makeApiError(404, 'NOT_FOUND', 'Recipient not found'));
    renderEditPage();
    expect(await screen.findByRole('heading', { name: 'Recipient not found' })).toBeInTheDocument();
  });
});
