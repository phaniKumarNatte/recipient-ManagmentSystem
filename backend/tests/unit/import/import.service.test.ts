import { ImportService } from '../../../src/modules/import/import.service';
import type { Importer } from '../../../src/modules/import/importers/importer.interface';
import type { FileType, ImportResult } from '../../../src/modules/import/import.types';
import { RecipientService } from '../../../src/modules/recipient';
import { InMemoryRecipientRepository } from '../../fakes/InMemoryRecipientRepository';
import { InMemoryConsentRepository } from '../../fakes/InMemoryConsentRepository';

/** A stub importer that returns whatever result we give it. The service can't tell it's fake. */
class StubImporter implements Importer {
  constructor(private readonly result: ImportResult) {}
  async parse(): Promise<ImportResult> {
    return this.result;
  }
}

function buildService(result: ImportResult) {
  const repository = new InMemoryRecipientRepository();
  const stub = new StubImporter(result);
  const importers: Record<FileType, Importer> = { csv: stub, xlsx: stub, json: stub };
  return {
    repository,
    service: new ImportService(
      importers,
      new RecipientService(repository, new InMemoryConsentRepository()),
    ),
  };
}

describe('ImportService (with a stub Importer)', () => {
  it('saves the valid rows and passes the row errors through', async () => {
    const { service, repository } = buildService({
      valid: [{ row: 2, name: 'Ana', email: 'ana@example.com', tags: ['VIP'] }],
      errors: [{ row: 3, message: 'email: Invalid email' }],
    });

    const summary = await service.importFile(Buffer.from(''), 'csv');

    expect(summary).toEqual({
      importedCount: 1,
      failedCount: 1,
      errors: [{ row: 3, message: 'email: Invalid email' }],
    });
    expect((await repository.findByEmail('ana@example.com'))?.tags).toEqual(['vip']);
  });

  it('keeps the first of two identical emails in the same file', async () => {
    const { service } = buildService({
      valid: [
        { row: 2, name: 'Ana', email: 'ana@example.com', tags: [] },
        { row: 5, name: 'Ana 2', email: 'ana@example.com', tags: [] },
      ],
      errors: [],
    });

    const summary = await service.importFile(Buffer.from(''), 'xlsx');

    expect(summary.importedCount).toBe(1);
    expect(summary.errors).toEqual([
      { row: 5, message: 'Duplicate email in this file (same as row 2)' },
    ]);
  });

  it('reports emails that already exist as row errors', async () => {
    const { service, repository } = buildService({
      valid: [{ row: 2, name: 'Ana', email: 'ana@example.com', tags: [] }],
      errors: [],
    });
    repository.seed({ name: 'Existing', email: 'ana@example.com', tags: [] });

    const summary = await service.importFile(Buffer.from(''), 'csv');

    expect(summary).toMatchObject({ importedCount: 0, failedCount: 1 });
  });
});
