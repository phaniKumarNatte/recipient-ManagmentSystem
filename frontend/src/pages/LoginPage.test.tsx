import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './LoginPage';

function renderLoginPage() {
  render(<LoginPage />);
  return {
    email: screen.getByLabelText('Email'),
    password: screen.getByLabelText('Password'),
    submit: screen.getByRole('button', { name: 'Sign in' }),
  };
}

describe('LoginPage', () => {
  it('renders the email field, password field and sign-in button', () => {
    const { email, password, submit } = renderLoginPage();
    expect(email).toBeInTheDocument();
    expect(password).toBeInTheDocument();
    expect(submit).toBeInTheDocument();
  });

  it('shows required errors when submitting an empty form', async () => {
    const { submit } = renderLoginPage();
    await userEvent.click(submit);
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('shows an error for an invalid email format', async () => {
    const { email, submit } = renderLoginPage();
    await userEvent.type(email, 'not-an-email');
    await userEvent.click(submit);
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
  });

  it('shows an error for a short password', async () => {
    const { email, password, submit } = renderLoginPage();
    await userEvent.type(email, 'admin@example.com');
    await userEvent.type(password, 'short');
    await userEvent.click(submit);
    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
  });

  it('marks invalid fields with aria-invalid', async () => {
    const { email, submit } = renderLoginPage();
    await userEvent.click(submit);
    await screen.findByText('Email is required');
    expect(email).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a loading state while signing in', async () => {
    const { email, password, submit } = renderLoginPage();
    await userEvent.type(email, 'admin@example.com');
    await userEvent.type(password, 'Admin@12345');
    await userEvent.click(submit);
    expect(await screen.findByRole('button', { name: /signing in/i })).toBeDisabled();
  });

  it('shows a welcome message for valid credentials', async () => {
    const { email, password, submit } = renderLoginPage();
    await userEvent.type(email, 'admin@example.com');
    await userEvent.type(password, 'Admin@12345');
    await userEvent.click(submit);
    expect(await screen.findByText(/welcome back, admin user/i, {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it('shows an error for wrong credentials', async () => {
    const { email, password, submit } = renderLoginPage();
    await userEvent.type(email, 'admin@example.com');
    await userEvent.type(password, 'WrongPassword1');
    await userEvent.click(submit);
    expect(await screen.findByRole('alert', {}, { timeout: 2000 })).toHaveTextContent(
      'Invalid email or password',
    );
  });
});
