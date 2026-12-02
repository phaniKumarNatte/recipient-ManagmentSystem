import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { UserRole } from '../../modules/auth/auth.types';
import { forbidden, unauthorized } from '../utils/ApiError';

/**
 * SOLID (ISP, Step 221): all the role check needs is "what is this user's role right now?".
 * The auth module's MongoUserRepository implements it; a test fake is one line.
 * Returns null when the user no longer exists.
 */
export interface RoleReader {
  getUserRole(userId: string): Promise<UserRole | null>;
}

/**
 * Builds the authorization middleware (Steps 210, 221). Use it AFTER `authenticate`.
 *   401 = we don't know who you are (no/invalid token, or the user was deleted)
 *   403 = we know who you are, but your role can't do this
 *
 * The role is read FRESH from the database, not trusted from the JWT: if an admin is
 * demoted, their old token stops working for admin routes immediately.
 */
export function createRequireRole(roles: RoleReader) {
  return function requireRole(...allowedRoles: UserRole[]): RequestHandler {
    return (req: Request, _res: Response, next: NextFunction): void => {
      if (!req.user) {
        next(unauthorized());
        return;
      }
      roles
        .getUserRole(req.user.id)
        .then((role) => {
          if (role === null) {
            next(unauthorized('User no longer exists'));
          } else if (!allowedRoles.includes(role)) {
            next(forbidden('You do not have permission to do this'));
          } else {
            next();
          }
        })
        .catch(next);
    };
  };
}
