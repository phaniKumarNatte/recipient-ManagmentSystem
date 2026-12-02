import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError';
import type { ApiErrorBody } from '../types/common';
import { logger } from '../utils/logger';

/** Runs when no route matched (Step 44). */
export function notFoundHandler(req: Request, res: Response<ApiErrorBody>): void {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} not found` },
  });
}

/** body-parser marks broken JSON bodies with type "entity.parse.failed". */
function isJsonParseError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    (error as { type: unknown }).type === 'entity.parse.failed'
  );
}

/** body-parser marks bodies over the size limit with type "entity.too.large". */
function isBodyTooLargeError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    (error as { type: unknown }).type === 'entity.too.large'
  );
}

/** MongoDB reports a unique-index violation with code 11000. */
function isDuplicateKeyError(
  error: unknown,
): error is { code: number; keyPattern?: Record<string, unknown> } {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}

/**
 * Translates any thrown error into an HTTP response (Step 159).
 * This is the ONLY place that decides status codes for errors — controllers and services just throw.
 * Express recognizes an error handler by its FOUR parameters. Stack traces never reach the client.
 */
export function errorHandler(
  error: unknown,
  req: Request,
  res: Response<ApiErrorBody>,
  next: NextFunction,
): void {
  // If we reject a request before reading its body (e.g. 401/403/415 on a file upload),
  // read and discard the rest first. Otherwise the client may see "connection reset"
  // instead of our JSON error.
  if (!req.readableEnded) {
    req.once('end', () => sendError(error, res));
    req.once('error', () => sendError(error, res));
    req.resume();
    return;
  }
  void next;
  sendError(error, res);
}

function sendError(error: unknown, res: Response<ApiErrorBody>): void {
  if (res.headersSent) return;
  // 1. Our own, expected errors
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    });
    return;
  }

  // 2. Validation errors (e.g. a schema parsed outside the validate middleware)
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: error.flatten().fieldErrors,
      },
    });
    return;
  }

  // 3. Broken JSON in the request body
  if (isJsonParseError(error)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' },
    });
    return;
  }

  // 3b. Request body bigger than express.json's limit (Step 231)
  if (isBodyTooLargeError(error)) {
    res.status(413).json({
      success: false,
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'The request body is too large' },
    });
    return;
  }

  // 4. Unique index violation (two requests raced past the duplicate check)
  if (isDuplicateKeyError(error)) {
    const isEmail = error.keyPattern !== undefined && 'email' in error.keyPattern;
    res.status(409).json({
      success: false,
      error: isEmail
        ? { code: 'DUPLICATE_EMAIL', message: 'A record with this email already exists' }
        : { code: 'DUPLICATE_KEY', message: 'This value already exists' },
    });
    return;
  }

  // 5. A malformed id reached Mongoose (e.g. findById('abc'))
  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: `Invalid value for ${error.path}` },
    });
    return;
  }

  // 6. Anything else is a bug: log it, but tell the client nothing internal.
  logger.error('Unhandled error', {
    requestId: res.locals.requestId as string | undefined,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
}
