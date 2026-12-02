import request from 'supertest';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

function names(body: { data: { items: Array<{ name: string }> } }): string[] {
  return body.data.items.map((item) => item.name).sort();
}

describe('Recipient filtering', () => {
  let token: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
    await RecipientModel.insertMany([
      {
        name: 'Ana',
        email: 'ana@example.com',
        tags: ['vip', 'newsletter'],
        createdAt: new Date('2026-01-05T10:00:00Z'),
      },
      {
        name: 'Bo',
        email: 'bo@example.com',
        tags: ['newsletter'],
        createdAt: new Date('2026-01-15T10:00:00Z'),
      },
      {
        name: 'Cy',
        email: 'cy@example.com',
        tags: ['trial'],
        createdAt: new Date('2026-01-31T23:00:00Z'),
      },
      { name: 'Gone', email: 'gone@example.com', tags: ['deleted-only'], isDeleted: true },
    ]);
  });

  describe('GET /api/recipients?tag=', () => {
    it('returns only recipients with that tag (case-insensitive input)', async () => {
      const response = await request(app).get('/api/recipients?tag=NEWSLETTER').set(bearer(token));
      expect(names(response.body)).toEqual(['Ana', 'Bo']);
    });
  });

  describe('GET /api/recipients?createdFrom=&createdTo=', () => {
    it('includes both ends of the date range', async () => {
      const response = await request(app)
        .get('/api/recipients?createdFrom=2026-01-15&createdTo=2026-01-31')
        .set(bearer(token));
      expect(names(response.body)).toEqual(['Bo', 'Cy']);
    });

    it('combines the tag filter, the date range and the search', async () => {
      const response = await request(app)
        .get('/api/recipients?tag=newsletter&createdFrom=2026-01-10&search=b')
        .set(bearer(token));
      expect(names(response.body)).toEqual(['Bo']);
    });

    it('returns 400 when createdFrom is after createdTo', async () => {
      const response = await request(app)
        .get('/api/recipients?createdFrom=2026-02-01&createdTo=2026-01-01')
        .set(bearer(token));
      expect(response.status).toBe(400);
      expect(response.body.error.details.createdFrom).toBeDefined();
    });

    it('returns 400 for a badly formatted date', async () => {
      const response = await request(app)
        .get('/api/recipients?createdFrom=01/02/2026')
        .set(bearer(token));
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/recipients/tags', () => {
    it('returns the distinct, sorted tags of active recipients only', async () => {
      const response = await request(app).get('/api/recipients/tags').set(bearer(token));
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual(['newsletter', 'trial', 'vip']);
    });
  });
});
