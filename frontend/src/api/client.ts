import axios from 'axios';

/**
 * The single Axios instance used by every api/*.api.ts module (Step 60).
 * Components never import axios directly.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

/** This file is the only place that knows the localStorage key for the token. */
export const TOKEN_STORAGE_KEY = 'rms_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

// ---------------------------------------------------------------------------
// Request interceptor (Step 76): attach the token to every request automatically.
// ---------------------------------------------------------------------------
apiClient.interceptors.request.use((requestConfig) => {
  const token = getStoredToken();
  if (token) {
    requestConfig.headers.Authorization = `Bearer ${token}`;
  }
  return requestConfig;
});

// ---------------------------------------------------------------------------
// Response interceptor (Step 77): a 401 means our session is over.
// AuthProvider registers what to do (log out) — this file doesn't know about React.
// ---------------------------------------------------------------------------
type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      // A failed login is a normal "wrong password" — not an expired session.
      const isLoginRequest = error.config?.url?.includes('/auth/login') ?? false;
      if (!isLoginRequest) {
        unauthorizedHandler?.();
      }
    }
    return Promise.reject(error);
  },
);
