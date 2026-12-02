import request from 'supertest';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

function names(body: { data: { items: Array<{ name: string }> } }): string[] {
  return body.data.items.map((item) => item.name).sort();
}

describe('GET /api/recipients?search=', () => {
  let token: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
    await RecipientModel.insertMany([
      { name: 'Ana Ruiz', email: 'ana@example.com' },
      { name: 'Bo Chen', email: 'bo@shop.io' },
      { name: 'Anabel Ortiz', email: 'anabel@example.com' },
      { name: 'Deleted Ana', email: 'gone@example.com', isDeleted: true },
      { name: 'Dot.Name', email: 'dot@example.com' },
    ]);
  });

  it('matches names case-insensitively', async () => {
    const response = await request(app).get('/api/recipients?search=ANA').set(bearer(token));
    expect(names(response.body)).toEqual(['Ana Ruiz', 'Anabel Ortiz']);
  });

  it('matches emails too', async () => {
    const response = await request(app).get('/api/recipients?search=shop.io').set(bearer(token));
    expect(names(response.body)).toEqual(['Bo Chen']);
  });

  it('never returns soft-deleted recipients', async () => {
    const response = await request(app).get('/api/recipients?search=deleted').set(bearer(token));
    expect(response.body.data.items).toEqual([]);
  });

  it('treats regex characters literally (escapeRegex)', async () => {
    const dot = await request(app).get('/api/recipients?search=t.N').set(bearer(token));
    expect(names(dot.body)).toEqual(['Dot.Name']);

    const paren = await request(app).get('/api/recipients?search=(').set(bearer(token));
    expect(paren.status).toBe(200);
    expect(paren.body.data.items).toEqual([]);
  });

  it('counts only matching recipients in the total', async () => {
    const response = await request(app)
      .get('/api/recipients?search=ana&limit=1')
      .set(bearer(token));
    expect(response.body.data).toMatchObject({ total: 2, totalPages: 2 });
  });

  it('returns 400 for a search longer than 100 characters', async () => {
    const response = await request(app)
      .get(`/api/recipients?search=${'a'.repeat(101)}`)
      .set(bearer(token));
    expect(response.status).toBe(400);
  });
});
