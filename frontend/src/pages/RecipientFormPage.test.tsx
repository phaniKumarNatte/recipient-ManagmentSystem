import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import RecipientFormPage from './RecipientFormPage';
import { createRecipient } from '../api/recipients.api';
import { renderWithProviders } from '../test/renderWithProviders';
import { makeApiError } from '../test/axiosError';

vi.mock('../api/recipients.api', () => ({ createRecipient: vi.fn(), getRecipient: vi.fn() }));
const mockedCreate = vi.mocked(createRecipient);

function renderPage() {
  renderWithProviders(
    <Routes>
      <Route path="/recipients/new" element={<RecipientFormPage />} />
      <Route path="/recipients" element={<h1>Recipient list</h1>} />
    </Routes>,
    { route: '/recipients/new' },
  );
}

async function fillValidForm() {
  await userEvent.type(screen.getByLabelText('Name *'), 'Ana Ruiz');
  await userEvent.type(screen.getByLabelText('Email *'), 'ana@example.com');
  await userEvent.type(screen.getByLabelText('Tags'), 'vip{Enter}');
}

describe('RecipientFormPage', () => {
  beforeEach(() => {
    mockedCreate.mockReset();
  });

  it('shows required-field errors for an empty form and does not call the API', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));
    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('rejects an invalid phone number', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Phone'), '12');
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));
    expect(await screen.findByText(/enter a valid phone number/i)).toBeInTheDocument();
  });

  it('sends the payload without an empty phone, shows a toast and goes to the list', async () => {
    mockedCreate.mockResolvedValue({
      id: 'r1',
      name: 'Ana Ruiz',
      email: 'ana@example.com',
      tags: ['vip'],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    renderPage();
    await fillValidForm();
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));

    expect(await screen.findByRole('heading', { name: 'Recipient list' })).toBeInTheDocument();
    expect(screen.getByText('Recipient Ana Ruiz was created.')).toBeInTheDocument();
    expect(mockedCreate).toHaveBeenCalledWith({ name: 'Ana Ruiz', email: 'ana@example.com', tags: ['vip'] });
  });

  it('shows a 409 duplicate email under the email field', async () => {
    mockedCreate.mockRejectedValue(
      makeApiError(409, 'DUPLICATE_EMAIL', 'A recipient with this email already exists'),
    );
    renderPage();
    await fillValidForm();
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));

    expect(await screen.findByText('A recipient with this email already exists')).toBeInTheDocument();
    expect(screen.getByLabelText('Email *')).toHaveAttribute('aria-invalid', 'true');
  });

  it('maps 400 field details from the server onto the fields', async () => {
    mockedCreate.mockRejectedValue(
      makeApiError(400, 'VALIDATION_ERROR', 'Invalid input', { name: ['Name is not allowed'] }),
    );
    renderPage();
    await fillValidForm();
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));
    expect(await screen.findByText('Name is not allowed')).toBeInTheDocument();
  });

  it('shows a form-level alert for unexpected errors', async () => {
    mockedCreate.mockRejectedValue(makeApiError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    renderPage();
    await fillValidForm();
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });
});
