import type { UserRole } from '../../modules/auth/auth.types';

/** What the authenticate middleware attaches to the request (Step 69). */
export interface AuthUser {
  id: string;
  role: UserRole;
}

// Declaration merging: we ADD a property to Express's own Request interface,
// so `req.user` is typed everywhere without casts.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
