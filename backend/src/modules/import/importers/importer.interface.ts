import type { ImportResult } from '../import.types';

/**
 * SOLID (OCP, Step 186): every file format implements this ONE interface.
 * The import service only talks to `Importer`, so adding a format means adding a class —
 * never editing the service.
 *
 * SOLID (LSP, Step 192): the BEHAVIOR every implementation must honor.
 * TypeScript can only check the shape below; these rules are checked by the shared
 * contract test suite (tests/unit/import/importer.contract.test.ts):
 *
 * 1. Always resolve to `{ valid, errors }` — both arrays, never another shape.
 * 2. NEVER throw because of a bad ROW. A bad row becomes one entry in `errors`
 *    ({ row, message }) and the remaining rows are still processed.
 * 3. Row numbers match what the user sees in the file (header-based formats start at 2).
 * 4. Valid rows are already validated and normalized with the recipient schema.
 * 5. An empty file (or header only) resolves to `{ valid: [], errors: [] }`.
 * 6. Only a FILE-level problem (cannot be read at all) may reject — with a 400 ApiError.
 */
export interface Importer {
  /**
   * Reads a whole file and validates every row.
   *
   * @returns the valid rows and the row errors.
   */
  parse(buffer: Buffer): Promise<ImportResult>;
}
