import request from 'supertest';
import { app } from '../../../src/app';
import { UserModel } from '../../../src/modules/auth/auth.model';
import { hashPassword } from '../../../src/shared/utils/password';
import { clearTestDb, startTestDb, stopTestDb } from '../../helpers/testDb';

describe('POST /api/auth/login', () => {
  beforeAll(startTestDb);
  afterAll(stopTestDb);

  beforeEach(async () => {
    await clearTestDb();
    await UserModel.create({
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: await hashPassword('Admin@12345'),
      role: 'admin',
    });
  });

  it('returns a token and the public user for valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin@12345' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(typeof response.body.data.token).toBe('string');
    expect(response.body.data.user).toEqual({
      id: expect.any(String),
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
    });
  });

  it('never returns the password hash', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin@12345' });

    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
  });

  it('accepts the email in any letter case', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ADMIN@example.com', password: 'Admin@12345' });

    expect(response.status).toBe(200);
  });

  it('returns 401 for a wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'WrongPassword1' });

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    });
  });

  it('returns the same 401 for an unknown email (no user enumeration)', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Admin@12345' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('returns 400 with field details for an invalid body', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toHaveProperty('email');
    expect(response.body.error.details).toHaveProperty('password');
  });
});
