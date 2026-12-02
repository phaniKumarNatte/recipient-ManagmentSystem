import type { RecipientService } from '../recipient';
import { badRequest } from '../../shared/utils/ApiError';
import type { Importer } from './importers/importer.interface';
import type {
  FileType,
  ImportResult,
  ImportSummary,
  RecipientInput,
  RowError,
} from './import.types';

/**
 * SOLID (OCP, Step 188): this service is now CLOSED for modification but OPEN for extension.
 * It has no idea which formats exist — it just asks the registry for the right Importer.
 * New format? Write a class, register it. This file stays untouched.
 */
export class ImportService {
  constructor(
    private readonly importers: Record<FileType, Importer>,
    private readonly recipients: RecipientService,
  ) {}

  async importFile(buffer: Buffer, fileType: FileType): Promise<ImportSummary> {
    const importer = this.importers[fileType];
    if (!importer) throw badRequest(`Unsupported file type: ${String(fileType)}`);

    const parsed = await importer.parse(buffer);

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
        duplicateErrors.push({
          row: input.row,
          message: `Duplicate email in this file (same as row ${firstRow})`,
        });
      } else {
        seen.set(input.email, input.row);
        unique.push(input);
      }
    }
    return { valid: unique, errors: [...errors, ...duplicateErrors] };
  }
}
