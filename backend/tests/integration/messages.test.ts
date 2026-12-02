import request from 'supertest';
import { Types } from 'mongoose';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

describe('POST /api/messages/send', () => {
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
  });

  function send(body: object) {
    return request(app).post('/api/messages/send').set(bearer(token)).send(body);
  }

  it('sends an email to every selected recipient', async () => {
    const response = await send({
      recipientIds: [anaId, boId],
      channel: 'email',
      message: 'Hello!',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.results).toEqual([
      { recipientId: anaId, status: 'sent', messageId: expect.stringMatching(/^email_/) },
      { recipientId: boId, status: 'sent', messageId: expect.stringMatching(/^email_/) },
    ]);
  });

  it('reports recipients without a phone as failed for SMS (the request still succeeds)', async () => {
    const response = await send({ recipientIds: [anaId, boId], channel: 'sms', message: 'Hi' });

    expect(response.status).toBe(200);
    expect(response.body.data.results[0].status).toBe('sent');
    expect(response.body.data.results[1]).toEqual({
      recipientId: boId,
      status: 'failed',
      error: 'Recipient has no phone number',
    });
  });

  it('reports unknown recipients as failed', async () => {
    const unknownId = new Types.ObjectId().toString();
    const response = await send({ recipientIds: [unknownId], channel: 'email', message: 'Hi' });
    expect(response.body.data.results[0]).toMatchObject({
      status: 'failed',
      error: 'Recipient not found',
    });
  });

  it.each([
    [{ recipientIds: [], channel: 'email', message: 'Hi' }, 'recipientIds'],
    [{ recipientIds: ['abc'], channel: 'email', message: 'Hi' }, 'recipientIds'],
    [{ recipientIds: ['000000000000000000000001'], channel: 'fax', message: 'Hi' }, 'channel'],
    [{ recipientIds: ['000000000000000000000001'], channel: 'email', message: '   ' }, 'message'],
  ])('returns 400 for invalid input %#', async (body, field) => {
    const response = await send(body);
    expect(response.status).toBe(400);
    expect(response.body.error.details).toHaveProperty(field);
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).post('/api/messages/send').send({});
    expect(response.status).toBe(401);
  });
});
