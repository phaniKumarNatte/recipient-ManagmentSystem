import * as XLSX from 'xlsx';
import { badRequest } from '../../../shared/utils/ApiError';
import { validateRawRows } from '../rowValidation';
import type { ImportResult } from '../import.types';
import type { Importer } from './importer.interface';

/**
 * Reads the FIRST sheet of an .xlsx workbook; row 1 is the header.
 * step4b: honors the Importer contract like every other importer (LSP) — bad rows become
 * row errors (via the shared validateRawRows), and the result is always { valid, errors }.
 */
export class ExcelImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    let rows: unknown[];
    try {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = firstSheetName ? workbook.Sheets[firstSheetName] : undefined;
      if (!sheet) throw new Error('The workbook has no sheets');
      rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    } catch {
      throw badRequest('The Excel file could not be read');
    }
    return validateRawRows(rows, 2);
  }
}
