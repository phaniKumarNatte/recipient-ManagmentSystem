import request from 'supertest';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

describe('Delivery logs', () => {
  let token: string;
  let anaId: string;
  let boId: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
    anaId = (
      await RecipientModel.create({ name: 'Ana', email: 'ana@example.com', phone: '+15551234567' })
    ).id as string;
    boId = (await RecipientModel.create({ name: 'Bo', email: 'bo@example.com' })).id as string;

    // 2 emails (both sent) + 2 SMS (Ana sent, Bo failed: no phone) = 4 logs
    await request(app)
      .post('/api/messages/send')
      .set(bearer(token))
      .send({ recipientIds: [anaId, boId], channel: 'email', message: 'Email' });
    await request(app)
      .post('/api/messages/send')
      .set(bearer(token))
      .send({ recipientIds: [anaId, boId], channel: 'sms', message: 'SMS' });
  });

  it('logs every send attempt, newest first', async () => {
    const response = await request(app).get('/api/deliveries').set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ page: 1, limit: 20, total: 4, totalPages: 1 });
    expect(response.body.data.items[0]).toMatchObject({
      recipientId: boId,
      recipientName: 'Bo',
      channel: 'sms',
      status: 'failed',
      error: 'Recipient has no phone number',
    });
  });

  it.each([
    ['channel=email', 2],
    ['status=failed', 1],
    ['channel=sms&status=sent', 1],
  ])('filters by %s', async (query, expected) => {
    const response = await request(app).get(`/api/deliveries?${query}`).set(bearer(token));
    expect(response.body.data.total).toBe(expected);
  });

  it('filters by recipient (delivery history)', async () => {
    const response = await request(app)
      .get(`/api/deliveries?recipientId=${anaId}`)
      .set(bearer(token));
    expect(response.body.data.total).toBe(2);
    expect(
      response.body.data.items.every((log: { recipientId: string }) => log.recipientId === anaId),
    ).toBe(true);
  });

  it('keeps the logs when the recipient is soft-deleted', async () => {
    await request(app).delete(`/api/recipients/${anaId}`).set(bearer(token));
    const response = await request(app)
      .get(`/api/deliveries?recipientId=${anaId}`)
      .set(bearer(token));
    expect(response.body.data.items[0].recipientName).toBe('Ana');
  });

  it('returns 400 for invalid filters', async () => {
    const response = await request(app)
      .get('/api/deliveries?status=lost&recipientId=abc')
      .set(bearer(token));
    expect(response.status).toBe(400);
    expect(Object.keys(response.body.error.details)).toEqual(
      expect.arrayContaining(['status', 'recipientId']),
    );
  });
});
