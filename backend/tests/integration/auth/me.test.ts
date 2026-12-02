import request from 'supertest';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { app } from '../../../src/app';
import { UserModel } from '../../../src/modules/auth/auth.model';
import { hashPassword } from '../../../src/shared/utils/password';
import { signAccessToken } from '../../../src/shared/utils/jwt';
import { clearTestDb, startTestDb, stopTestDb } from '../../helpers/testDb';

describe('GET /api/auth/me (authenticate middleware)', () => {
  let adminToken: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);

  beforeEach(async () => {
    await clearTestDb();
    const admin = await UserModel.create({
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: await hashPassword('Admin@12345'),
      role: 'admin',
    });
    adminToken = signAccessToken({ sub: admin.id as string, role: 'admin' });
  });

  it('returns 401 when the Authorization header is missing', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 when the header does not use the Bearer scheme', async () => {
    const response = await request(app).get('/api/auth/me').set('Authorization', adminToken);
    expect(response.status).toBe(401);
  });

  it('returns 401 for a token signed with a different secret', async () => {
    const forged = jwt.sign(
      { sub: 'x', role: 'admin' },
      'some-other-secret-that-is-32-chars-long!!',
    );
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forged}`);
    expect(response.status).toBe(401);
  });

  it('returns 401 with a session-expired message for an expired token', async () => {
    const expired = jwt.sign(
      { sub: 'x', role: 'admin', exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_SECRET ?? '',
    );
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expired}`);
    expect(response.status).toBe(401);
    expect(response.body.error.message).toMatch(/expired/i);
  });

  it('returns 401 when the user in a valid token no longer exists', async () => {
    const token = signAccessToken({ sub: new Types.ObjectId().toString(), role: 'admin' });
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
  });

  it('returns the current user for a valid token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(response.status).toBe(200);
    expect(response.body.data.user).toMatchObject({ email: 'admin@example.com', role: 'admin' });
  });
});
