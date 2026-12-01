import { describe, expect, it } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { getErrorMessage, getErrorStatus, isApiErrorBody } from './errors';

function axiosErrorWithResponse(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, {
    status,
    statusText: '',
    headers: {},
    config,
    data,
  });
}

describe('api/errors', () => {
  it('recognizes the backend error envelope', () => {
    expect(isApiErrorBody({ success: false, error: { code: 'X', message: 'Oops' } })).toBe(true);
    expect(isApiErrorBody({ success: true, data: {} })).toBe(false);
    expect(isApiErrorBody('text')).toBe(false);
  });

  it('uses the backend message when the response has the error envelope', () => {
    const error = axiosErrorWithResponse(401, {
      success: false,
      error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
    });
    expect(getErrorMessage(error)).toBe('Invalid email or password');
    expect(getErrorStatus(error)).toBe(401);
  });

  it('returns a friendly message for network errors (no response)', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK');
    expect(getErrorMessage(error)).toMatch(/cannot reach the server/i);
    expect(getErrorStatus(error)).toBeNull();
  });

  it('handles plain Error objects and unknown values', () => {
    expect(getErrorMessage(new Error('Boom'))).toBe('Boom');
    expect(getErrorMessage(42)).toBe('Something went wrong');
  });
});
