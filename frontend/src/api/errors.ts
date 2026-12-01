import axios from 'axios';
import type { ApiErrorBody } from '../types/api.types';

/** Type guard: does this unknown value look like our backend's error envelope? */
export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { success?: unknown; error?: unknown };
  if (candidate.success !== false) return false;
  if (typeof candidate.error !== 'object' || candidate.error === null) return false;
  return typeof (candidate.error as { message?: unknown }).message === 'string';
}

/** Extracts the backend error body from an Axios error, if there is one. */
export function getApiErrorBody(error: unknown): ApiErrorBody | null {
  if (axios.isAxiosError(error) && isApiErrorBody(error.response?.data)) {
    return error.response.data;
  }
  return null;
}

/** HTTP status of a failed request, or null for network errors and non-Axios errors. */
export function getErrorStatus(error: unknown): number | null {
  return axios.isAxiosError(error) ? (error.response?.status ?? null) : null;
}

/** True when a request was cancelled with an AbortController (Step 136). */
export function isCanceledError(error: unknown): boolean {
  return axios.isCancel(error);
}

/**
 * Turns ANY thrown value into a message we can show to the user (Step 64).
 * `catch (error)` gives us `unknown`, so we must narrow it before reading properties.
 */
export function getErrorMessage(error: unknown): string {
  const body = getApiErrorBody(error);
  if (body) {
    return body.error.message;
  }
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'Cannot reach the server. Please check your connection and try again.';
    }
    return `Request failed with status ${error.response.status}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong';
}
