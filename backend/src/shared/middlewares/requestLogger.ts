import type { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger';

/** Logs one line per request when the response finishes: method, URL, status and duration. */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startedAt = Date.now();
  res.on('finish', () => {
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`, {
      requestId: res.locals.requestId as string | undefined,
    });
  });
  next();
}
