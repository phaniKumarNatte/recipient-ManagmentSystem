import type { CreateRecipientInput } from '../recipient';

/** The file types we can import. `as const` → a runtime list AND a union type. */
export const FILE_TYPES = ['csv', 'xlsx', 'json'] as const;
export type FileType = (typeof FILE_TYPES)[number];

export function isFileType(value: string): value is FileType {
  return (FILE_TYPES as readonly string[]).includes(value);
}

/** A valid row, remembering which row of the file it came from (for error messages). */
export type RecipientInput = CreateRecipientInput & { row: number };

export interface RowError {
  row: number;
  message: string;
}

/** The result of reading a file: the good rows and the problems. */
export interface ImportResult {
  valid: RecipientInput[];
  errors: RowError[];
}

/** What the API returns after an import. */
export interface ImportSummary {
  importedCount: number;
  failedCount: number;
  errors: RowError[];
}
