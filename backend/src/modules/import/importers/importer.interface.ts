import type { ImportResult } from '../import.types';

/**
 * SOLID (OCP, Step 186): every file format implements this ONE interface.
 * The import service only talks to `Importer`, so adding a format means adding a class —
 * never editing the service.
 */
export interface Importer {
  /**
   * Reads a whole file and validates every row.
   *
   * @returns the valid rows and the row errors.
   */
  parse(buffer: Buffer): Promise<ImportResult>;
}
