/**
 * An error that already knows its HTTP status and error code (Step 158).
 * Services throw it; the central errorHandler turns it into a JSON response.
 * This way services never touch `res` — they don't know they are behind HTTP.
 */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Small factory functions keep call sites short and consistent.
export function badRequest(message: string, details?: unknown): ApiError {
  return new ApiError(400, 'VALIDATION_ERROR', message, details);
}

export function unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED'): ApiError {
  return new ApiError(401, code, message);
}

export function forbidden(message = 'You do not have permission to do this'): ApiError {
  return new ApiError(403, 'FORBIDDEN', message);
}

export function notFound(message = 'Not found'): ApiError {
  return new ApiError(404, 'NOT_FOUND', message);
}

export function conflict(code: string, message: string): ApiError {
  return new ApiError(409, code, message);
}
