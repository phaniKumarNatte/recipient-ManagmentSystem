import request from 'supertest';
import { app } from '../../src/app';
import { UserModel } from '../../src/modules/auth/auth.model';
import { hashPassword } from '../../src/shared/utils/password';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer } from '../helpers/authHelper';

/*
 * END-TO-END API journey (Step 224): one realistic story through the whole backend,
 * using only HTTP — exactly what the React app does.
 */
describe('Recipient lifecycle (full API journey)', () => {
  beforeAll(async () => {
    await startTestDb();
    await clearTestDb();
    await UserModel.create({
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: await hashPassword('Admin@12345'),
      role: 'admin',
    });
  });
  afterAll(stopTestDb);

  it('logs in, manages a recipient, respects consent, keeps history and soft-deletes', async () => {
    // 1. Log in like the login form does
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin@12345' });
    expect(login.status).toBe(200);
    const auth = bearer(login.body.data.token as string);

    // 2. Create a recipient
    const created = await request(app)
      .post('/api/recipients')
      .set(auth)
      .send({ name: 'Ana Ruiz', email: 'ana@example.com', phone: '+15551234567', tags: ['VIP'] });
    expect(created.status).toBe(201);
    const id = created.body.data.id as string;

    // 3. Find it through search + tag filter
    const found = await request(app).get('/api/recipients?search=ana&tag=vip').set(auth);
    expect(found.body.data.items.map((r: { id: string }) => r.id)).toEqual([id]);

    // 4. Edit it
    const updated = await request(app)
      .patch(`/api/recipients/${id}`)
      .set(auth)
      .send({ name: 'Ana R. Ruiz' });
    expect(updated.body.data.name).toBe('Ana R. Ruiz');

    // 5. Opt out of SMS, then send on both channels
    await request(app).put(`/api/recipients/${id}/consents/sms`).set(auth).send({ optedIn: false });
    const sms = await request(app)
      .post('/api/messages/send')
      .set(auth)
      .send({ recipientIds: [id], channel: 'sms', message: 'Flash sale!' });
    const email = await request(app)
      .post('/api/messages/send')
      .set(auth)
      .send({ recipientIds: [id], channel: 'email', message: 'Welcome!' });
    expect(sms.body.data.results[0].status).toBe('skipped');
    expect(email.body.data.results[0].status).toBe('sent');

    // 6. The delivery history shows both attempts, newest first
    const history = await request(app).get(`/api/deliveries?recipientId=${id}`).set(auth);
    expect(history.body.data.items.map((log: { status: string }) => log.status)).toEqual([
      'sent',
      'skipped',
    ]);

    // 7. Soft delete: gone from lists, but the history remains
    expect((await request(app).delete(`/api/recipients/${id}`).set(auth)).status).toBe(200);
    expect((await request(app).get(`/api/recipients/${id}`).set(auth)).status).toBe(404);
    expect(
      (await request(app).get(`/api/deliveries?recipientId=${id}`).set(auth)).body.data.total,
    ).toBe(2);
  });
});
