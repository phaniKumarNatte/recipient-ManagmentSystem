import request from 'supertest';
import { Types } from 'mongoose';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

describe('GET /api/recipients/:id', () => {
  let token: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
  });

  it('returns the recipient', async () => {
    const recipient = await RecipientModel.create({
      name: 'Ana',
      email: 'ana@example.com',
      tags: ['vip'],
    });
    const response = await request(app)
      .get(`/api/recipients/${recipient.id as string}`)
      .set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ id: recipient.id, name: 'Ana', tags: ['vip'] });
  });

  it('returns 400 for a malformed id', async () => {
    const response = await request(app).get('/api/recipients/not-an-id').set(bearer(token));
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for an id that does not exist', async () => {
    const response = await request(app)
      .get(`/api/recipients/${new Types.ObjectId().toString()}`)
      .set(bearer(token));
    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({ code: 'NOT_FOUND', message: 'Recipient not found' });
  });

  it('returns 404 for a soft-deleted recipient', async () => {
    const recipient = await RecipientModel.create({
      name: 'Gone',
      email: 'gone@example.com',
      isDeleted: true,
    });
    const response = await request(app)
      .get(`/api/recipients/${recipient.id as string}`)
      .set(bearer(token));
    expect(response.status).toBe(404);
  });
});
