import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecipientFormPage from './RecipientFormPage';

describe('RecipientFormPage (mock create)', () => {
  it('shows required-field errors for an empty form', async () => {
    render(<RecipientFormPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));
    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
  });

  it('rejects an invalid phone number', async () => {
    render(<RecipientFormPage />);
    await userEvent.type(screen.getByLabelText('Name *'), 'Ana Ruiz');
    await userEvent.type(screen.getByLabelText('Email *'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Phone'), '12');
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));
    expect(await screen.findByText(/enter a valid phone number/i)).toBeInTheDocument();
  });

  it('creates a recipient and shows a success message', async () => {
    render(<RecipientFormPage />);
    await userEvent.type(screen.getByLabelText('Name *'), 'Ana Ruiz');
    await userEvent.type(screen.getByLabelText('Email *'), 'ana@example.com');
    await userEvent.type(screen.getByLabelText('Tags'), 'vip{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));

    expect(
      await screen.findByText('Recipient Ana Ruiz was created.', {}, { timeout: 2000 }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Name *')).toHaveValue('');
  });

  it('shows an error when the email is already taken', async () => {
    render(<RecipientFormPage />);
    await userEvent.type(screen.getByLabelText('Name *'), 'Ana Ruiz');
    await userEvent.type(screen.getByLabelText('Email *'), 'taken@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Create recipient' }));
    expect(await screen.findByRole('alert', {}, { timeout: 2000 })).toHaveTextContent(
      'A recipient with this email already exists',
    );
  });
});
