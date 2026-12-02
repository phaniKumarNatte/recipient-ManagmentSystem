import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { verifyAccessToken } from '../utils/jwt';
import { unauthorized } from '../utils/ApiError';

/**
 * Authentication middleware (Step 70).
 * Reads "Authorization: Bearer <token>", verifies it and sets req.user.
 * Any route registered after this middleware can trust req.user.
 * Since Step 159 it reports problems by passing an ApiError to next().
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    next(unauthorized('Authentication required'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (error: unknown) {
    if (error instanceof jwt.TokenExpiredError) {
      next(unauthorized('Your session has expired. Please sign in again.'));
      return;
    }
    next(unauthorized('Invalid authentication token'));
  }
}
