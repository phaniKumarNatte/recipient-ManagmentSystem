import { RecipientService } from '../../../src/modules/recipient/recipient.service';
import { ApiError } from '../../../src/shared/utils/ApiError';
import { InMemoryRecipientRepository } from '../../fakes/InMemoryRecipientRepository';
import { InMemoryConsentRepository } from '../../fakes/InMemoryConsentRepository';

/*
 * Unit tests for the business rules (Step 170).
 * No MongoDB, no Express: we inject a fake repository through the constructor (DIP).
 * These run in milliseconds.
 */
describe('RecipientService', () => {
  let repository: InMemoryRecipientRepository;
  let service: RecipientService;

  beforeEach(() => {
    // Arrange (shared): a fresh fake and a service that depends only on the interface.
    repository = new InMemoryRecipientRepository();
    service = new RecipientService(repository, new InMemoryConsentRepository());
  });

  describe('create', () => {
    it('stores the recipient with normalized, de-duplicated tags', async () => {
      const created = await service.create({
        name: 'Ana',
        email: 'ana@example.com',
        tags: ['VIP', 'vip', 'News'],
      });
      expect(created.tags).toEqual(['vip', 'news']);
      expect(await repository.findActiveById(created.id)).toMatchObject({ name: 'Ana' });
    });

    it('throws a 409 DUPLICATE_EMAIL when the email is already used', async () => {
      repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });

      // Act + Assert
      await expect(
        service.create({ name: 'Other', email: 'ana@example.com', tags: [] }),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: 'DUPLICATE_EMAIL',
      });
    });

    it('treats a soft-deleted recipient as still owning its email', async () => {
      repository.seed({ name: 'Gone', email: 'gone@example.com', tags: [], isDeleted: true });
      await expect(
        service.create({ name: 'New', email: 'gone@example.com', tags: [] }),
      ).rejects.toBeInstanceOf(ApiError);
    });
  });

  describe('getById', () => {
    it('throws 404 for a missing recipient', async () => {
      await expect(service.getById('999')).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('update', () => {
    it('allows a recipient to keep its own email', async () => {
      const ana = repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });
      const updated = await service.update(ana.id, { email: 'ana@example.com', name: 'Ana R.' });
      expect(updated.name).toBe('Ana R.');
    });

    it("rejects another recipient's email with 409", async () => {
      const ana = repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });
      repository.seed({ name: 'Bo', email: 'bo@example.com', tags: [] });
      await expect(service.update(ana.id, { email: 'bo@example.com' })).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    it('removes the phone when an empty string is sent', async () => {
      const ana = repository.seed({
        name: 'Ana',
        email: 'ana@example.com',
        phone: '+15551234567',
        tags: [],
      });
      const updated = await service.update(ana.id, { phone: '' });
      expect(updated.phone).toBeUndefined();
    });
  });

  describe('softDelete', () => {
    it('marks the recipient as deleted and hides it from reads', async () => {
      const ana = repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });

      await service.softDelete(ana.id);

      expect(repository.findRaw(ana.id)?.isDeleted).toBe(true);
      await expect(service.getById(ana.id)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('throws 404 when deleting twice', async () => {
      const ana = repository.seed({ name: 'Ana', email: 'ana@example.com', tags: [] });
      await service.softDelete(ana.id);
      await expect(service.softDelete(ana.id)).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('list (pagination)', () => {
    beforeEach(() => {
      for (let i = 1; i <= 25; i += 1) {
        repository.seed({ name: `Person ${i}`, email: `p${i}@example.com`, tags: [] });
      }
    });

    it('returns the requested page with correct metadata', async () => {
      const page = await service.list({ page: 2, limit: 10 });
      expect(page).toMatchObject({ page: 2, limit: 10, total: 25, totalPages: 3 });
      expect(page.items).toHaveLength(10);
      expect(page.items[0]?.name).toBe('Person 15'); // newest first: 25..16 on page 1
    });

    it('returns a partial last page', async () => {
      const page = await service.list({ page: 3, limit: 10 });
      expect(page.items).toHaveLength(5);
    });

    it('returns zero pages when nothing matches', async () => {
      const page = await service.list({ page: 1, limit: 10, search: 'nobody' });
      expect(page).toMatchObject({ items: [], total: 0, totalPages: 0 });
    });
  });
});
