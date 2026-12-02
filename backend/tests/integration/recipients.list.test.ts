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
    await RecipientModel.create({
      name: 'Old',
      email: 'old@example.com',
      createdAt: new Date('2026-01-01'),
    });
    await RecipientModel.create({
      name: 'New',
      email: 'new@example.com',
      createdAt: new Date('2026-02-01'),
    });
    await RecipientModel.create({ name: 'Gone', email: 'gone@example.com', isDeleted: true });

    const response = await request(app).get('/api/recipients').set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.data.items.map((r: { name: string }) => r.name)).toEqual(['New', 'Old']);
  });

  describe('pagination', () => {
    beforeEach(async () => {
      const recipients = Array.from({ length: 25 }, (_, index) => ({
        name: `Person ${index + 1}`,
        email: `person${index + 1}@example.com`,
        createdAt: new Date(2026, 0, index + 1),
      }));
      await RecipientModel.insertMany(recipients);
    });

    it('uses page 1 and limit 10 by default and returns metadata', async () => {
      const response = await request(app).get('/api/recipients').set(bearer(token));
      expect(response.body.data).toMatchObject({ page: 1, limit: 10, total: 25, totalPages: 3 });
      expect(response.body.data.items).toHaveLength(10);
      expect(response.body.data.items[0].name).toBe('Person 25');
    });

    it('returns the last, partial page', async () => {
      const response = await request(app).get('/api/recipients?page=3&limit=10').set(bearer(token));
      expect(response.body.data.items).toHaveLength(5);
      expect(response.body.data.items[4].name).toBe('Person 1');
    });

    it('returns an empty page beyond the last page', async () => {
      const response = await request(app).get('/api/recipients?page=9').set(bearer(token));
      expect(response.status).toBe(200);
      expect(response.body.data.items).toEqual([]);
      expect(response.body.data.total).toBe(25);
    });

    it.each(['page=0', 'page=abc', 'limit=0', 'limit=101'])(
      'returns 400 for invalid query %s',
      async (query) => {
        const response = await request(app).get(`/api/recipients?${query}`).set(bearer(token));
        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
      },
    );
  });
});
