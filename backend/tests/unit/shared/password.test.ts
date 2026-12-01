import { comparePassword, hashPassword } from '../../../src/shared/utils/password';

describe('password utils', () => {
  it('hashes a password so the hash is not the plain text', async () => {
    const hash = await hashPassword('Admin@12345');
    expect(hash).not.toBe('Admin@12345');
    expect(hash.startsWith('$2')).toBe(true);
  });

  it('returns true when comparing the correct password', async () => {
    const hash = await hashPassword('Admin@12345');
    await expect(comparePassword('Admin@12345', hash)).resolves.toBe(true);
  });

  it('returns false when comparing a wrong password', async () => {
    const hash = await hashPassword('Admin@12345');
    await expect(comparePassword('wrong-password', hash)).resolves.toBe(false);
  });
});
