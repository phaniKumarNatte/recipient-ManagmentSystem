import * as XLSX from 'xlsx';
import { createRecipientSchema } from '../../recipient';
import type { ImportResult } from '../import.types';
import type { Importer } from './importer.interface';

/*
 * ============================================================================
 *  step4a — INTENTIONAL Liskov Substitution violation
 * ----------------------------------------------------------------------------
 *  This class still says `implements Importer`, and TypeScript is happy because
 *  of the cast at the end. But its BEHAVIOR breaks the contract that every other
 *  importer follows:
 *    1. It THROWS on the first bad row instead of reporting a row error.
 *    2. It returns a DIFFERENT SHAPE ({ rows, problems }) instead of { valid, errors }.
 *  ImportService was written for the contract, so it crashes at runtime with a 500
 *  (result.valid is undefined). TypeScript checks SHAPES, not BEHAVIOR.
 *  We fix this in Steps 192–193 (step4b).
 * ============================================================================
 */
interface ExcelRowsResult {
  rows: Array<{ name: string; email: string; phone?: string; tags: string[] }>;
  problems: string[];
}

export class ExcelImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0] ?? '';
    const sheet = workbook.Sheets[sheetName];
    const raw: Array<Record<string, unknown>> = sheet ? XLSX.utils.sheet_to_json(sheet, { defval: '' }) : [];

    const result: ExcelRowsResult = { rows: [], problems: [] };
    raw.forEach((record, index) => {
      const parsed = createRecipientSchema.safeParse({
        name: record.name,
        email: record.email,
        phone: record.phone ? String(record.phone) : undefined,
        tags: typeof record.tags === 'string' && record.tags ? record.tags.split(';') : [],
      });
      if (!parsed.success) {
        // ❌ Violation 1: one bad row aborts the whole file.
        throw new Error(`Bad Excel row ${index + 2}`);
      }
      result.rows.push(parsed.data);
    });

    // ❌ Violation 2: a different shape, hidden from TypeScript with a double cast.
    return result as unknown as ImportResult;
  }
}
