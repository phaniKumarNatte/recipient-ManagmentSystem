import { AxiosError, AxiosHeaders } from 'axios';

/** Builds an AxiosError that looks like a real failed response from our backend. */
export function makeApiError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError(message, 'ERR_BAD_REQUEST', config, undefined, {
    status,
    statusText: '',
    headers: {},
    config,
    data: { success: false, error: { code, message, ...(details ? { details } : {}) } },
  });
}
