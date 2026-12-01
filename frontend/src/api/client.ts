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
