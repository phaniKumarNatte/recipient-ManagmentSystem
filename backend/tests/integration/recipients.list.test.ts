import request from 'supertest';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

describe('GET /api/recipients', () => {
  let token: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/recipients');
    expect(response.status).toBe(401);
  });

  it('returns an empty list when there are no recipients', async () => {
    const response = await request(app).get('/api/recipients').set(bearer(token));
    expect(response.status).toBe(200);
    expect(response.body.data.items).toEqual([]);
  });

  it('returns recipients newest first and hides soft-deleted ones', async () => {
    await RecipientModel.create({ name: 'Old', email: 'old@example.com', createdAt: new Date('2026-01-01') });
    await RecipientModel.create({ name: 'New', email: 'new@example.com', createdAt: new Date('2026-02-01') });
    await RecipientModel.create({ name: 'Gone', email: 'gone@example.com', isDeleted: true });

    const response = await request(app).get('/api/recipients').set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.data.items.map((r: { name: string }) => r.name)).toEqual(['New', 'Old']);
  });
});
