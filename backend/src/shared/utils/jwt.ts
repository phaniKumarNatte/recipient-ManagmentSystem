import jwt, { type SignOptions } from 'jsonwebtoken';
import { config } from '../config';
import { USER_ROLES, type UserRole } from '../../modules/auth/auth.types';

/** What we put inside the token. `sub` (subject) is the standard claim for the user id. */
export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
  });
}

function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

/**
 * Verifies the signature and expiry, then checks the payload shape (Step 70).
 * Throws if the token is invalid, expired, or doesn't contain what we expect.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded: unknown = jwt.verify(token, config.jwtSecret);

  if (typeof decoded !== 'object' || decoded === null) {
    throw new jwt.JsonWebTokenError('Invalid token payload');
  }
  const { sub, role } = decoded as { sub?: unknown; role?: unknown };
  if (typeof sub !== 'string' || !isUserRole(role)) {
    throw new jwt.JsonWebTokenError('Invalid token payload');
  }
  return { sub, role };
}
