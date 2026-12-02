import request from 'supertest';
import { app } from '../../src/app';

describe('Production hardening (Steps 231, 234)', () => {
  it('sends security headers and hides the Express fingerprint', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toBeDefined();
  });

  it('gives every response a request id, and reuses a valid incoming one', async () => {
    const generated = await request(app).get('/api/health');
    expect(generated.headers['x-request-id']).toMatch(/^[\w-]+$/);

    const reused = await request(app).get('/api/health').set('X-Request-Id', 'abc-123');
    expect(reused.headers['x-request-id']).toBe('abc-123');
  });

  it('returns 413 PAYLOAD_TOO_LARGE for a JSON body over the limit', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ email: 'a@example.com', password: 'x'.repeat(200_000) }));
    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('exposes rate-limit headers on the login endpoint', async () => {
    const response = await request(app).post('/api/auth/login').send({});
    expect(response.headers['ratelimit-policy'] ?? response.headers['ratelimit']).toBeDefined();
  });
});
