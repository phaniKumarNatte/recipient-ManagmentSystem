import jwt, { type SignOptions } from 'jsonwebtoken';
import { config } from '../config';
import type { UserRole } from '../../modules/auth/auth.types';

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
