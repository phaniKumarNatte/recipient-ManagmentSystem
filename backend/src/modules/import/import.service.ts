import { parse as parseCsv } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import type { RecipientService } from '../recipient';
import { badRequest } from '../../shared/utils/ApiError';
import { validateRawRows } from './rowValidation';
import type { FileType, ImportResult, ImportSummary, RecipientInput, RowError } from './import.types';

/*
 * ============================================================================
 *  step3a — INTENTIONAL Open/Closed violation
 * ----------------------------------------------------------------------------
 *  The service knows every file format through a `switch`. To support a new
 *  format (JSON, XML…) we must OPEN this file and edit it — and re-test
 *  everything in it. We fix this in Steps 185–189.
 * ============================================================================
 */
export class ImportService {
  constructor(private readonly recipients: RecipientService) {}

  async importFile(buffer: Buffer, fileType: FileType): Promise<ImportSummary> {
    let parsed: ImportResult;

    switch (fileType) {
      case 'csv': {
        let rows: unknown[];
        try {
          rows = parseCsv(buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true });
        } catch {
          throw badRequest('The CSV file could not be read');
        }
        parsed = validateRawRows(rows, 2); // row 1 is the header
        break;
      }
      case 'xlsx': {
        let rows: unknown[];
        try {
          const workbook = XLSX.read(buffer, { type: 'buffer' });
          const firstSheetName = workbook.SheetNames[0];
          const sheet = firstSheetName ? workbook.Sheets[firstSheetName] : undefined;
          if (!sheet) throw new Error('No sheet');
          rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        } catch {
          throw badRequest('The Excel file could not be read');
        }
        parsed = validateRawRows(rows, 2);
        break;
      }
      default:
        throw badRequest(`Unsupported file type: ${String(fileType)}`);
    }

    const { valid, errors } = this.removeDuplicatesInFile(parsed);
    const saved = await this.recipients.createMany(valid);
    const allErrors = [...errors, ...saved.errors].sort((a, b) => a.row - b.row);

    return { importedCount: saved.importedCount, failedCount: allErrors.length, errors: allErrors };
  }

  /** The same email twice in one file: keep the first, report the others. */
  private removeDuplicatesInFile({ valid, errors }: ImportResult): ImportResult {
    const seen = new Map<string, number>();
    const unique: RecipientInput[] = [];
    const duplicateErrors: RowError[] = [];

    for (const input of valid) {
      const firstRow = seen.get(input.email);
      if (firstRow !== undefined) {
        duplicateErrors.push({ row: input.row, message: `Duplicate email in this file (same as row ${firstRow})` });
      } else {
        seen.set(input.email, input.row);
        unique.push(input);
      }
    }
    return { valid: unique, errors: [...errors, ...duplicateErrors] };
  }
}
