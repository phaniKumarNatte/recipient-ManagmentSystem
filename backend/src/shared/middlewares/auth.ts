import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { verifyAccessToken } from '../utils/jwt';
import type { ApiErrorBody } from '../types/common';

function sendUnauthorized(res: Response<ApiErrorBody>, message: string): void {
  res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message } });
}

/**
 * Authentication middleware (Step 70).
 * Reads "Authorization: Bearer <token>", verifies it and sets req.user.
 * Any route registered after this middleware can trust req.user.
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    sendUnauthorized(res, 'Authentication required');
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (error: unknown) {
    if (error instanceof jwt.TokenExpiredError) {
      sendUnauthorized(res, 'Your session has expired. Please sign in again.');
      return;
    }
    sendUnauthorized(res, 'Invalid authentication token');
  }
}
