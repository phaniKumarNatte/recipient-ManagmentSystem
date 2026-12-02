import path from 'node:path';
import request from 'supertest';
import { app } from '../../src/app';
import { RecipientModel } from '../../src/modules/recipient/recipient.model';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/testDb';
import { bearer, getAdminToken } from '../helpers/authHelper';

const fixture = (name: string): string => path.join(__dirname, '..', 'fixtures', name);

describe('POST /api/imports/recipients', () => {
  let token: string;

  beforeAll(startTestDb);
  afterAll(stopTestDb);
  beforeEach(async () => {
    await clearTestDb();
    token = await getAdminToken();
  });

  function upload(fileName: string) {
    return request(app)
      .post('/api/imports/recipients')
      .set(bearer(token))
      .attach('file', fixture(fileName));
  }

  it('returns 401 without a token', async () => {
    // No file attached: the server answers 401 before reading any upload. (Attaching a file here
    // makes Supertest fail with ECONNRESET, because the server closes the connection mid-upload.)
    const response = await request(app).post('/api/imports/recipients');
    expect(response.status).toBe(401);
  });

  describe('CSV', () => {
    it('imports every row of a valid file', async () => {
      const response = await upload('recipients-valid.csv');

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual({ importedCount: 3, failedCount: 0, errors: [] });
      const ana = await RecipientModel.findOne({ email: 'ana@example.com' });
      expect(ana?.tags).toEqual(['vip', 'newsletter']);
    });

    it('imports the good rows and reports the bad ones with row numbers', async () => {
      const response = await upload('recipients-mixed.csv');

      expect(response.status).toBe(200);
      expect(response.body.data.importedCount).toBe(2); // Ana + Dev
      expect(response.body.data.failedCount).toBe(3);
      expect(response.body.data.errors.map((e: { row: number }) => e.row)).toEqual([3, 4, 5]);
      expect(response.body.data.errors[2].message).toMatch(/duplicate email in this file/i);
    });

    it('reports emails that already exist in the database as row errors', async () => {
      await RecipientModel.create({ name: 'Existing', email: 'bo@example.com' });
      const response = await upload('recipients-valid.csv');

      expect(response.body.data.importedCount).toBe(2);
      expect(response.body.data.errors).toEqual([
        { row: 3, message: 'A recipient with this email already exists' },
      ]);
    });

    it('accepts a file with only a header (nothing to import)', async () => {
      const response = await upload('recipients-header-only.csv');
      expect(response.body.data).toEqual({ importedCount: 0, failedCount: 0, errors: [] });
    });

    it('returns 400 for a file that cannot be parsed', async () => {
      const response = await upload('recipients-broken.csv');
      expect(response.status).toBe(400);
    });
  });

  describe('Excel (.xlsx)', () => {
    it('imports a valid workbook, including numeric phone cells', async () => {
      const response = await upload('recipients-valid.xlsx');
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual({ importedCount: 3, failedCount: 0, errors: [] });
      const carla = await RecipientModel.findOne({ email: 'carla@example.com' });
      expect(carla?.phone).toBe('447700900123');
    });

    it('imports the good rows and reports the bad ones', async () => {
      const response = await upload('recipients-mixed.xlsx');
      expect(response.body.data.importedCount).toBe(2);
      expect(response.body.data.errors).toEqual([
        { row: 3, message: expect.stringMatching(/name|email/) },
      ]);
    });
  });

  describe('JSON (added in step3b without editing the service)', () => {
    it('imports a valid JSON array', async () => {
      const response = await upload('recipients-valid.json');
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual({ importedCount: 3, failedCount: 0, errors: [] });
    });

    it('reports bad items with 1-based row numbers', async () => {
      const response = await upload('recipients-mixed.json');
      expect(response.body.data.importedCount).toBe(2);
      expect(response.body.data.errors.map((e: { row: number }) => e.row)).toEqual([2, 3]);
    });

    it('returns 400 when the JSON is not an array', async () => {
      const response = await upload('recipients-not-array.json');
      expect(response.status).toBe(400);
    });
  });

  describe('upload validation', () => {
    it('returns 415 for an unsupported file type', async () => {
      const response = await upload('notes.txt');
      expect(response.status).toBe(415);
      expect(response.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');
    });

    it('returns 400 when no file is attached', async () => {
      const response = await request(app).post('/api/imports/recipients').set(bearer(token));
      expect(response.status).toBe(400);
    });

    it('returns 413 for a file larger than MAX_UPLOAD_MB', async () => {
      const big = Buffer.alloc(3 * 1024 * 1024, 'a'); // 3 MB > default 2 MB
      const response = await request(app)
        .post('/api/imports/recipients')
        .set(bearer(token))
        .attach('file', big, 'big.csv');
      expect(response.status).toBe(413);
      expect(response.body.error.code).toBe('FILE_TOO_LARGE');
    });
  });
});
