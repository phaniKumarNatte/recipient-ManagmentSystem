import type { ReactElement } from 'react';
import { render, type RenderResult } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

interface Options {
  /** Starting URL, e.g. '/recipients?page=2'. */
  route?: string;
}

/** Renders UI inside the same providers the real app uses (router + auth + toasts). */
export function renderWithProviders(ui: ReactElement, { route = '/' }: Options = {}): RenderResult {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <ToastProvider>{ui}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}
