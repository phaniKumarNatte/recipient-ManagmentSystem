import type { NextFunction, Request, RequestHandler, Response } from 'express';

type AsyncRouteHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

/**
 * Express 4 does not catch errors from async handlers (Step 158).
 * Without this wrapper a rejected promise would never reach errorHandler — the request would hang.
 * With it, every controller method can simply `throw` (or let a service throw).
 */
export function asyncHandler(handler: AsyncRouteHandler): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}
