import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AxiosError, AxiosHeaders } from 'axios';
import LoginPage from './LoginPage';
import { login } from '../api/auth.api';

// Replace the real API module with a mock: tests never make HTTP requests.
vi.mock('../api/auth.api', () => ({ login: vi.fn() }));
const mockedLogin = vi.mocked(login);

function renderLoginPage() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  return {
    email: screen.getByLabelText('Email'),
    password: screen.getByLabelText('Password'),
    submit: screen.getByRole('button', { name: 'Sign in' }),
  };
}

async function fillValidCredentials(email: HTMLElement, password: HTMLElement) {
  await userEvent.type(email, 'admin@example.com');
  await userEvent.type(password, 'Admin@12345');
}

describe('LoginPage', () => {
  beforeEach(() => {
    mockedLogin.mockReset();
    localStorage.clear();
  });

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
    expect(mockedLogin).not.toHaveBeenCalled();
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
    mockedLogin.mockReturnValue(new Promise(() => {})); // never resolves
    const { email, password, submit } = renderLoginPage();
    await fillValidCredentials(email, password);
    await userEvent.click(submit);
    expect(await screen.findByRole('button', { name: /signing in/i })).toBeDisabled();
  });

  it('stores the token and redirects to the dashboard on success', async () => {
    mockedLogin.mockResolvedValue({
      token: 'jwt-token',
      user: { id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'admin' },
    });
    const { email, password, submit } = renderLoginPage();
    await fillValidCredentials(email, password);
    await userEvent.click(submit);

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(mockedLogin).toHaveBeenCalledWith({ email: 'admin@example.com', password: 'Admin@12345' });
    expect(localStorage.getItem('rms_token')).toBe('jwt-token');
  });

  it('shows the server message for invalid credentials', async () => {
    const config = { headers: new AxiosHeaders() };
    mockedLogin.mockRejectedValue(
      new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
        data: { success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
      }),
    );
    const { email, password, submit } = renderLoginPage();
    await fillValidCredentials(email, password);
    await userEvent.click(submit);
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
