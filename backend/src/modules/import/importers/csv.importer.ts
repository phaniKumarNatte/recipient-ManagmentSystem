import { parse as parseCsv } from 'csv-parse/sync';
import { badRequest } from '../../../shared/utils/ApiError';
import { validateRawRows } from '../rowValidation';
import type { ImportResult } from '../import.types';
import type { Importer } from './importer.interface';

/** Reads CSV files: the first line is the header (name,email,phone,tags). */
export class CsvImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    let rows: unknown[];
    try {
      rows = parseCsv(buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    } catch {
      throw badRequest('The CSV file could not be read');
    }
    return validateRawRows(rows, 2); // row 1 is the header
  }
}
