import request from 'supertest';
import { Types } from 'mongoose';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken, getViewerToken } from '../helpers/authHelper';

describe('Consent management', () => {
  let adminToken: string;
  let anaId: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    adminToken = await getAdminToken();
    anaId = (
      await RecipientModel.create({ name: 'Ana', email: 'ana@example.com', phone: '+15551234567' })
    ).id as string;
  });

  it('starts opted in to every channel (opt-out model)', async () => {
    const response = await request(app)
      .get(`/api/recipients/${anaId}/consents`)
      .set(bearer(adminToken));
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ email: true, sms: true });
  });

  it('lets an admin opt a recipient out of one channel', async () => {
    const response = await request(app)
      .put(`/api/recipients/${anaId}/consents/sms`)
      .set(bearer(adminToken))
      .send({ optedIn: false });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ email: true, sms: false });
  });

  it('can opt back in (the record is updated, not duplicated)', async () => {
    const url = `/api/recipients/${anaId}/consents/sms`;
    await request(app).put(url).set(bearer(adminToken)).send({ optedIn: false });
    const response = await request(app).put(url).set(bearer(adminToken)).send({ optedIn: true });
    expect(response.body.data.sms).toBe(true);
  });

  it('skips opted-out recipients when sending, and logs them as skipped', async () => {
    await request(app)
      .put(`/api/recipients/${anaId}/consents/sms`)
      .set(bearer(adminToken))
      .send({ optedIn: false });

    const sms = await request(app)
      .post('/api/messages/send')
      .set(bearer(adminToken))
      .send({ recipientIds: [anaId], channel: 'sms', message: 'Hi' });
    expect(sms.body.data.results[0]).toEqual({
      recipientId: anaId,
      status: 'skipped',
      error: 'Recipient opted out of sms',
    });

    const email = await request(app)
      .post('/api/messages/send')
      .set(bearer(adminToken))
      .send({ recipientIds: [anaId], channel: 'email', message: 'Hi' });
    expect(email.body.data.results[0].status).toBe('sent');

    const logs = await request(app).get('/api/deliveries?status=skipped').set(bearer(adminToken));
    expect(logs.body.data.total).toBe(1);
  });

  it('lets a viewer read but not change consent', async () => {
    const viewerToken = await getViewerToken();
    const read = await request(app)
      .get(`/api/recipients/${anaId}/consents`)
      .set(bearer(viewerToken));
    expect(read.status).toBe(200);

    const write = await request(app)
      .put(`/api/recipients/${anaId}/consents/email`)
      .set(bearer(viewerToken))
      .send({ optedIn: false });
    expect(write.status).toBe(403);
  });

  it('validates the channel, the body and the recipient', async () => {
    const badChannel = await request(app)
      .put(`/api/recipients/${anaId}/consents/fax`)
      .set(bearer(adminToken))
      .send({ optedIn: false });
    expect(badChannel.status).toBe(400);

    const badBody = await request(app)
      .put(`/api/recipients/${anaId}/consents/sms`)
      .set(bearer(adminToken))
      .send({ optedIn: 'no' });
    expect(badBody.status).toBe(400);

    const missing = await request(app)
      .get(`/api/recipients/${new Types.ObjectId().toString()}/consents`)
      .set(bearer(adminToken));
    expect(missing.status).toBe(404);
  });
});
