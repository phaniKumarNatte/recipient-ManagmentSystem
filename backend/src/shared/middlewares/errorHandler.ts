import type { NextFunction, Request, Response } from 'express';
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

/**
 * Basic centralized error handler (Step 44).
 * Express recognizes an error handler by its FOUR parameters.
 * It never sends stack traces to the client.
 */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response<ApiErrorBody>,
  _next: NextFunction,
): void {
  if (isJsonParseError(error)) {
    res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' },
    });
    return;
  }

  logger.error('Unhandled error', {
    message: error instanceof Error ? error.message : String(error),
  });
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
}
