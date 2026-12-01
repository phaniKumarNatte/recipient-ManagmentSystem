import request from 'supertest';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

const validRecipient = {
  name: 'Ana Ruiz',
  email: 'Ana@Example.com',
  phone: '+15551234567',
  tags: ['VIP', 'vip', 'newsletter'],
};

describe('POST /api/recipients', () => {
  let token: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).post('/api/recipients').send(validRecipient);
    expect(response.status).toBe(401);
  });

  it('creates a recipient and returns 201 with normalized data', async () => {
    const response = await request(app)
      .post('/api/recipients')
      .set(bearer(token))
      .send(validRecipient);

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: expect.any(String),
      name: 'Ana Ruiz',
      email: 'ana@example.com',
      phone: '+15551234567',
      tags: ['vip', 'newsletter'],
    });
    expect(response.body.data).not.toHaveProperty('_id');
    expect(response.body.data).not.toHaveProperty('isDeleted');
    expect(await RecipientModel.countDocuments()).toBe(1);
  });

  it('allows creating a recipient without phone and tags', async () => {
    const response = await request(app)
      .post('/api/recipients')
      .set(bearer(token))
      .send({ name: 'Bo Chen', email: 'bo@example.com' });

    expect(response.status).toBe(201);
    expect(response.body.data.tags).toEqual([]);
  });

  it('returns 400 with field details for invalid input', async () => {
    const response = await request(app)
      .post('/api/recipients')
      .set(bearer(token))
      .send({ name: 'A', email: 'not-an-email', phone: '12' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(response.body.error.details)).toEqual(
      expect.arrayContaining(['name', 'email', 'phone']),
    );
  });

  it('returns 409 for a duplicate email (case-insensitive)', async () => {
    await request(app).post('/api/recipients').set(bearer(token)).send(validRecipient);
    const response = await request(app)
      .post('/api/recipients')
      .set(bearer(token))
      .send({ ...validRecipient, email: 'ANA@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'DUPLICATE_EMAIL',
      message: 'A recipient with this email already exists',
    });
  });
});
