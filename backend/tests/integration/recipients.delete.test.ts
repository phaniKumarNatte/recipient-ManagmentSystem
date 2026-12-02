import request from 'supertest';
import { Types } from 'mongoose';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

describe('DELETE /api/recipients/:id (soft delete)', () => {
  let token: string;
  let anaId: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
    const ana = await RecipientModel.create({
      name: 'Ana',
      email: 'ana@example.com',
      tags: ['vip'],
    });
    anaId = ana.id as string;
  });

  it('marks the recipient as deleted but keeps the document', async () => {
    const response = await request(app).delete(`/api/recipients/${anaId}`).set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ id: anaId, deletedAt: expect.any(String) });

    const stored = await RecipientModel.findById(anaId);
    expect(stored?.isDeleted).toBe(true);
    expect(stored?.deletedAt).toBeInstanceOf(Date);
  });

  it('hides the deleted recipient from the list, details and tags', async () => {
    await request(app).delete(`/api/recipients/${anaId}`).set(bearer(token));

    const list = await request(app).get('/api/recipients').set(bearer(token));
    expect(list.body.data.total).toBe(0);

    const details = await request(app).get(`/api/recipients/${anaId}`).set(bearer(token));
    expect(details.status).toBe(404);

    const tags = await request(app).get('/api/recipients/tags').set(bearer(token));
    expect(tags.body.data).toEqual([]);
  });

  it('returns 404 when deleting the same recipient twice', async () => {
    await request(app).delete(`/api/recipients/${anaId}`).set(bearer(token));
    const second = await request(app).delete(`/api/recipients/${anaId}`).set(bearer(token));
    expect(second.status).toBe(404);
  });

  it('keeps the email reserved: creating it again returns 409', async () => {
    await request(app).delete(`/api/recipients/${anaId}`).set(bearer(token));
    const response = await request(app)
      .post('/api/recipients')
      .set(bearer(token))
      .send({ name: 'Ana Again', email: 'ana@example.com' });
    expect(response.status).toBe(409);
  });

  it('returns 400 for a malformed id and 404 for an unknown id', async () => {
    const malformed = await request(app).delete('/api/recipients/123').set(bearer(token));
    expect(malformed.status).toBe(400);

    const unknown = await request(app)
      .delete(`/api/recipients/${new Types.ObjectId().toString()}`)
      .set(bearer(token));
    expect(unknown.status).toBe(404);
  });
});
