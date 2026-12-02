import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../../modules/auth/auth.types';
import { forbidden, unauthorized } from '../utils/ApiError';

/**
 * Authorization middleware (Step 210). Use it AFTER `authenticate`.
 *   401 = we don't know who you are (no/invalid token) → authenticate's job
 *   403 = we know who you are, but you're not allowed to do this → this middleware's job
 *
 * Phase 27: the role is read from the JWT (req.user.role).
 * Step 221 changes this to read the role fresh from the database through a RoleReader.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(unauthorized());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(forbidden('You do not have permission to do this'));
      return;
    }
    next();
  };
}
