export interface ImportRowError {
  row: number;
  message: string;
}

/** What POST /imports/recipients returns (Step 183). */
export interface ImportSummary {
  importedCount: number;
  failedCount: number;
  errors: ImportRowError[];
}
