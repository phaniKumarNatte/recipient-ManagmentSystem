import { UserModel } from '../../src/modules/auth/auth.model';
import type { UserRole } from '../../src/modules/auth/auth.types';
import { signAccessToken } from '../../src/shared/utils/jwt';

/**
 * Creates a user directly in the test database and returns a valid token for it.
 * Faster than calling /api/auth/login in every test (no bcrypt needed: the hash is never checked).
 */
export async function createUserWithToken(role: UserRole): Promise<{ id: string; token: string }> {
  const user = await UserModel.create({
    name: role === 'admin' ? 'Admin User' : 'Viewer User',
    email: `${role}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
    passwordHash: 'not-a-real-hash',
    role,
  });
  const id = user.id as string;
  return { id, token: signAccessToken({ sub: id, role }) };
}

export async function getAdminToken(): Promise<string> {
  return (await createUserWithToken('admin')).token;
}

export async function getViewerToken(): Promise<string> {
  return (await createUserWithToken('viewer')).token;
}

/** Shortcut for Supertest: `.set(bearer(token))`. */
export function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}
