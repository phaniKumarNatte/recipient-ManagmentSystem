import type { LoginRequest, LoginResponse } from '../types/auth.types';

/**
 * Temporary fake login (Step 30). It returns the same shape as the real API
 * so the UI doesn't change when we connect the backend in Step 63.
 */
const FAKE_USERS: Array<LoginResponse['user'] & { password: string }> = [
  { id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'admin', password: 'Admin@12345' },
  { id: 'u2', name: 'Viewer User', email: 'viewer@example.com', role: 'viewer', password: 'Viewer@12345' },
];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fakeLogin({ email, password }: LoginRequest): Promise<LoginResponse> {
  await delay(800);

  if (email === 'network@example.com') {
    throw new Error('Network error. Please check your connection and try again.');
  }

  const match = FAKE_USERS.find((user) => user.email === email && user.password === password);
  if (!match) {
    throw new Error('Invalid email or password');
  }

  const { password: _password, ...user } = match;
  void _password;
  return { token: 'fake-token', user };
}
