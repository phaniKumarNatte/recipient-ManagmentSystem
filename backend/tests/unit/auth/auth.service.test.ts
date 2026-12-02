import { AuthService } from '../../../src/modules/auth/auth.service';
import { hashPassword } from '../../../src/shared/utils/password';
import { verifyAccessToken } from '../../../src/shared/utils/jwt';
import { InMemoryUserRepository } from '../../fakes/InMemoryUserRepository';

describe('AuthService', () => {
  let users: InMemoryUserRepository;
  let service: AuthService;

  beforeAll(async () => {
    users = new InMemoryUserRepository();
    users.add({
      id: 'u1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
      passwordHash: await hashPassword('Admin@12345'),
    });
    service = new AuthService(users);
  });

  it('returns a valid token and the public user for correct credentials', async () => {
    const result = await service.login({ email: 'admin@example.com', password: 'Admin@12345' });

    expect(result.user).toEqual({
      id: 'u1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
    });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(verifyAccessToken(result.token)).toEqual({ sub: 'u1', role: 'admin' });
  });

  it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
    await expect(
      service.login({ email: 'admin@example.com', password: 'WrongPass1' }),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('rejects an unknown email with exactly the same error', async () => {
    await expect(
      service.login({ email: 'nobody@example.com', password: 'Admin@12345' }),
    ).rejects.toMatchObject({
      statusCode: 401,
      message: 'Invalid email or password',
    });
  });

  it('returns the current user, or 401 if the user no longer exists', async () => {
    await expect(service.getCurrentUser('u1')).resolves.toMatchObject({
      email: 'admin@example.com',
    });
    await expect(service.getCurrentUser('deleted')).rejects.toMatchObject({ statusCode: 401 });
  });
});
