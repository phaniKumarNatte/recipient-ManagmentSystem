import path from 'node:path';
import request from 'supertest';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken, getViewerToken } from '../helpers/authHelper';

describe('Roles and permissions (admin vs viewer)', () => {
  let viewerToken: string;
  let adminToken: string;
  let anaId: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    viewerToken = await getViewerToken();
    adminToken = await getAdminToken();
    anaId = (await RecipientModel.create({ name: 'Ana', email: 'ana@example.com' })).id as string;
  });

  describe('a viewer CAN read', () => {
    it.each([
      ['GET /api/recipients', '/api/recipients'],
      ['GET /api/recipients/tags', '/api/recipients/tags'],
      ['GET /api/deliveries', '/api/deliveries'],
    ])('%s → 200', async (_label, url) => {
      const response = await request(app).get(url).set(bearer(viewerToken));
      expect(response.status).toBe(200);
    });

    it('GET /api/recipients/:id → 200', async () => {
      const response = await request(app).get(`/api/recipients/${anaId}`).set(bearer(viewerToken));
      expect(response.status).toBe(200);
    });
  });

  describe('a viewer CANNOT write (403 FORBIDDEN)', () => {
    it('POST /api/recipients', async () => {
      const response = await request(app)
        .post('/api/recipients')
        .set(bearer(viewerToken))
        .send({ name: 'New Person', email: 'new@example.com' });
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(await RecipientModel.countDocuments()).toBe(1);
    });

    it('PATCH /api/recipients/:id', async () => {
      const response = await request(app)
        .patch(`/api/recipients/${anaId}`)
        .set(bearer(viewerToken))
        .send({ name: 'Hacked' });
      expect(response.status).toBe(403);
    });

    it('DELETE /api/recipients/:id', async () => {
      const response = await request(app)
        .delete(`/api/recipients/${anaId}`)
        .set(bearer(viewerToken));
      expect(response.status).toBe(403);
      expect((await RecipientModel.findById(anaId))?.isDeleted).toBe(false);
    });

    it('POST /api/imports/recipients', async () => {
      const response = await request(app)
        .post('/api/imports/recipients')
        .set(bearer(viewerToken))
        .attach('file', path.join(__dirname, '..', 'fixtures', 'recipients-valid.csv'));
      expect(response.status).toBe(403);
    });

    it('POST /api/messages/send', async () => {
      const response = await request(app)
        .post('/api/messages/send')
        .set(bearer(viewerToken))
        .send({ recipientIds: [anaId], channel: 'email', message: 'Hi' });
      expect(response.status).toBe(403);
    });
  });

  it('an admin can write', async () => {
    const response = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(adminToken))
      .send({ name: 'Ana R.' });
    expect(response.status).toBe(200);
  });

  it('reads the role fresh from the database: a demoted admin loses access with the same token', async () => {
    const { createUserWithToken } = await import('../helpers/authHelper');
    const { UserModel } = await import('../../src/modules/auth/auth.model');
    const admin = await createUserWithToken('admin');

    await UserModel.updateOne({ _id: admin.id }, { role: 'viewer' });

    const response = await request(app)
      .patch(`/api/recipients/${anaId}`)
      .set(bearer(admin.token))
      .send({ name: 'X Y' });
    expect(response.status).toBe(403);
  });

  it('checks the role before validating the body (403, not 400)', async () => {
    const response = await request(app).post('/api/recipients').set(bearer(viewerToken)).send({});
    expect(response.status).toBe(403);
  });
});
