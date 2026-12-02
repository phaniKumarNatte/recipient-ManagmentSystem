import { badRequest } from '../../../shared/utils/ApiError';
import { validateRawRows } from '../rowValidation';
import type { ImportResult } from '../import.types';
import type { Importer } from './importer.interface';

/**
 * Reads a JSON file containing an array of recipients (Step 189):
 *   [{ "name": "Ana", "email": "ana@example.com", "tags": ["vip"] }, …]
 *
 * Added WITHOUT editing import.service.ts — that is the Open/Closed Principle in action.
 */
export class JsonImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    let data: unknown;
    try {
      data = JSON.parse(buffer.toString('utf8'));
    } catch {
      throw badRequest('The JSON file could not be read');
    }

    if (!Array.isArray(data)) {
      throw badRequest('The JSON file must contain an array of recipients');
    }
    return validateRawRows(data, 1); // JSON has no header row: the first item is row 1
  }
}
