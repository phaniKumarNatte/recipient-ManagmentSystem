import type { NextFunction, Request, Response } from 'express';
import { createRequireRole, type RoleReader } from '../../../src/shared/middlewares/roleCheck';
import { ApiError } from '../../../src/shared/utils/ApiError';
import type { UserRole } from '../../../src/modules/auth/auth.types';

/** ISP: the whole fake RoleReader is one function. */
function readerReturning(role: UserRole | null): RoleReader {
  return { getUserRole: async () => role };
}

async function run(reader: RoleReader, user: Request['user']): Promise<unknown> {
  const requireRole = createRequireRole(reader);
  return new Promise((resolve) => {
    const next: NextFunction = (error?: unknown) => resolve(error);
    requireRole('admin')({ user } as Request, {} as Response, next);
  });
}

describe('requireRole (with a RoleReader)', () => {
  it('lets an admin through', async () => {
    await expect(
      run(readerReturning('admin'), { id: 'u1', role: 'admin' }),
    ).resolves.toBeUndefined();
  });

  it('returns 403 for a viewer', async () => {
    const error = await run(readerReturning('viewer'), { id: 'u2', role: 'viewer' });
    expect(error).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('trusts the database, not the token: a demoted user gets 403 even with an "admin" token', async () => {
    const error = await run(readerReturning('viewer'), { id: 'u1', role: 'admin' });
    expect(error).toMatchObject({ statusCode: 403 });
  });

  it('returns 401 when the user no longer exists', async () => {
    const error = await run(readerReturning(null), { id: 'gone', role: 'admin' });
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ statusCode: 401 });
  });

  it('returns 401 when authenticate did not run', async () => {
    const error = await run(readerReturning('admin'), undefined);
    expect(error).toMatchObject({ statusCode: 401 });
  });
});
