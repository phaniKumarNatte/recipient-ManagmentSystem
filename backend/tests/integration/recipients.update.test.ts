import request from 'supertest';
import { Types } from 'mongoose';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

describe('PATCH /api/recipients/:id', () => {
  let token: string;
  let anaId: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
    const ana = await RecipientModel.create({
      name: 'Ana Ruiz',
      email: 'ana@example.com',
      phone: '+15551234567',
      tags: ['vip'],
    });
    anaId = ana.id as string;
    await RecipientModel.create({ name: 'Bo Chen', email: 'bo@example.com' });
  });

  it('updates only the fields that were sent', async () => {
    const response = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(token))
      .send({ name: 'Ana R. Ruiz', tags: ['VIP', 'Partner'] });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      name: 'Ana R. Ruiz',
      email: 'ana@example.com',
      phone: '+15551234567',
      tags: ['vip', 'partner'],
    });
  });

  it('removes the phone when an empty string is sent', async () => {
    const response = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(token))
      .send({ phone: '' });
    expect(response.status).toBe(200);
    expect(response.body.data).not.toHaveProperty('phone');
  });

  it('allows keeping the same email', async () => {
    const response = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(token))
      .send({ email: 'ANA@example.com' });
    expect(response.status).toBe(200);
  });

  it('returns 409 when the email belongs to another recipient', async () => {
    const response = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(token))
      .send({ email: 'bo@example.com' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('DUPLICATE_EMAIL');
  });

  it('returns 400 for an empty body or invalid values', async () => {
    const empty = await request(app).patch(`/api/recipients/${anaId}`).set(bearer(token)).send({});
    expect(empty.status).toBe(400);

    const invalid = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(token))
      .send({ phone: '12' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.details.phone).toBeDefined();
  });

  it('returns 404 for a missing or soft-deleted recipient', async () => {
    const missing = await request(app)
      .patch(`/api/recipients/${new Types.ObjectId().toString()}`)
      .set(bearer(token))
      .send({ name: 'X Y' });
    expect(missing.status).toBe(404);

    await RecipientModel.updateOne({ _id: anaId }, { isDeleted: true });
    const deleted = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(token))
      .send({ name: 'X Y' });
    expect(deleted.status).toBe(404);
  });
});
