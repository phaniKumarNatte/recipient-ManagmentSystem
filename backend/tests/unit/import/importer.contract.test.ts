import * as XLSX from 'xlsx';
import type { Importer } from '../../../src/modules/import/importers/importer.interface';
import { CsvImporter } from '../../../src/modules/import/importers/csv.importer';
import { ExcelImporter } from '../../../src/modules/import/importers/excel.importer';
import { JsonImporter } from '../../../src/modules/import/importers/json.importer';
import { ApiError } from '../../../src/shared/utils/ApiError';

/*
 * SHARED CONTRACT TESTS (Step 192) — the behavioral side of LSP.
 * The SAME rules run against EVERY importer. Any new importer (e.g. XmlImporter) is added
 * to the list below and must pass all of them before the service can safely use it.
 */

interface Row {
  name: string;
  email: string;
  tags?: string;
}

const goodRows: Row[] = [
  { name: 'Ana Ruiz', email: 'ANA@example.com', tags: 'vip;newsletter' },
  { name: 'Bo Chen', email: 'bo@example.com' },
];
const mixedRows: Row[] = [
  { name: 'Ana Ruiz', email: 'ana@example.com' },
  { name: 'X', email: 'not-an-email' },
  { name: 'Bo Chen', email: 'bo@example.com' },
];

interface ImporterCase {
  label: string;
  importer: Importer;
  /** Builds a file in this format from rows. */
  build: (rows: Row[]) => Buffer;
  /** Row number of the first data row in this format. */
  firstRow: number;
  unreadable: Buffer;
}

const cases: ImporterCase[] = [
  {
    label: 'CsvImporter',
    importer: new CsvImporter(),
    build: (rows) =>
      Buffer.from(
        ['name,email,tags', ...rows.map((r) => `${r.name},${r.email},${r.tags ?? ''}`)].join('\n'),
      ),
    firstRow: 2,
    unreadable: Buffer.from('name,email\n"unterminated,quote'),
  },
  {
    label: 'ExcelImporter',
    importer: new ExcelImporter(),
    build: (rows) => {
      const workbook = XLSX.utils.book_new();
      const sheet = XLSX.utils.json_to_sheet(
        rows.map((r) => ({ name: r.name, email: r.email, tags: r.tags ?? '' })),
        { header: ['name', 'email', 'tags'] },
      );
      XLSX.utils.book_append_sheet(workbook, sheet, 'Recipients');
      return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    },
    firstRow: 2,
    unreadable: Buffer.from('PK\u0003\u0004 definitely not a real zip file'),
  },
  {
    label: 'JsonImporter',
    importer: new JsonImporter(),
    build: (rows) =>
      Buffer.from(
        JSON.stringify(rows.map((r) => ({ ...r, tags: r.tags ? r.tags.split(';') : [] }))),
      ),
    firstRow: 1,
    unreadable: Buffer.from('{ not json'),
  },
];

describe.each(cases)(
  '$label honors the Importer contract',
  ({ importer, build, firstRow, unreadable }) => {
    it('rule 1: resolves to { valid, errors } arrays', async () => {
      const result = await importer.parse(build(goodRows));
      expect(Object.keys(result).sort()).toEqual(['errors', 'valid']);
      expect(Array.isArray(result.valid)).toBe(true);
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it('rule 2: does NOT throw for a bad row — it reports it and keeps going', async () => {
      const result = await importer.parse(build(mixedRows));
      expect(result.valid.map((r) => r.email)).toEqual(['ana@example.com', 'bo@example.com']);
      expect(result.errors).toHaveLength(1);
    });

    it('rule 3: uses the row numbers the user sees in the file', async () => {
      const result = await importer.parse(build(mixedRows));
      expect(result.valid.map((r) => r.row)).toEqual([firstRow, firstRow + 2]);
      expect(result.errors[0]).toEqual({ row: firstRow + 1, message: expect.any(String) });
    });

    it('rule 4: returns validated, normalized rows', async () => {
      const result = await importer.parse(build(goodRows));
      expect(result.valid[0]).toMatchObject({
        name: 'Ana Ruiz',
        email: 'ana@example.com',
        tags: ['vip', 'newsletter'],
      });
      expect(result.valid[1]?.tags).toEqual([]);
    });

    it('rule 5: an empty file gives no rows and no errors', async () => {
      await expect(importer.parse(build([]))).resolves.toEqual({ valid: [], errors: [] });
    });

    it('rule 6: an unreadable file rejects with a 400 ApiError (file-level, not row-level)', async () => {
      const attempt = importer.parse(unreadable);
      await expect(attempt).rejects.toBeInstanceOf(ApiError);
      await expect(attempt).rejects.toMatchObject({ statusCode: 400 });
    });
  },
);
