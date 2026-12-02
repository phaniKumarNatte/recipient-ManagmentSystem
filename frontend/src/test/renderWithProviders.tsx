import type { ReactElement, ReactNode } from 'react';
import { render, type RenderResult } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, AuthProvider, type AuthContextValue } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import type { AuthUser } from '../types/auth.types';

export const testAdmin: AuthUser = { id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'admin' };
export const testViewer: AuthUser = { id: 'u2', name: 'Viewer User', email: 'viewer@example.com', role: 'viewer' };

interface Options {
  /** Starting URL, e.g. '/recipients?page=2'. */
  route?: string;
  /**
   * Who is logged in:
   * - a user object (default: admin) → a fixed, already-authenticated session
   * - 'real' → the real AuthProvider (for login/session tests that mock auth.api)
   */
  auth?: AuthUser | 'real';
}

function StaticAuth({ user, children }: { user: AuthUser; children: ReactNode }) {
  const value: AuthContextValue = {
    user,
    status: 'authenticated',
    login: async () => undefined,
    logout: () => undefined,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Renders UI inside the same providers the real app uses (router + auth + toasts). */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', auth = testAdmin }: Options = {},
): RenderResult {
  const content = <ToastProvider>{ui}</ToastProvider>;
  return render(
    <MemoryRouter initialEntries={[route]}>
      {auth === 'real' ? <AuthProvider>{content}</AuthProvider> : <StaticAuth user={auth}>{content}</StaticAuth>}
    </MemoryRouter>,
  );
}
