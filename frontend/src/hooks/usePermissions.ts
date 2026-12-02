import { useCallback } from 'react';
import { useAuth } from './useAuth';
import type { UserRole } from '../types/auth.types';

/** Everything the UI may need to ask permission for (Step 212). */
export type Action =
  | 'recipient:create'
  | 'recipient:edit'
  | 'recipient:delete'
  | 'recipient:import'
  | 'message:send';

/** Which role may do what. Mirrors the backend's requireRole('admin') on write routes. */
const ROLE_PERMISSIONS: Record<UserRole, readonly Action[]> = {
  admin: ['recipient:create', 'recipient:edit', 'recipient:delete', 'recipient:import', 'message:send'],
  viewer: [],
};

/**
 * SOLID (ISP, Step 212): components ask ONE narrow question — "can I do X?" —
 * instead of receiving the whole user/auth object and checking roles themselves.
 * Hiding a button is only UX: the backend still enforces every rule (403).
 */
export function usePermissions(): { can: (action: Action) => boolean } {
  const { user } = useAuth();
  const role = user?.role;

  const can = useCallback(
    (action: Action) => (role ? ROLE_PERMISSIONS[role].includes(action) : false),
    [role],
  );

  return { can };
}
