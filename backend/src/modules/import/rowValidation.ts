import { createRecipientSchema } from '../recipient';
import type { ImportResult, RowError, RecipientInput } from './import.types';

/** In CSV/Excel files, several tags live in one cell separated by ";" e.g. "vip;newsletter". */
const TAG_SEPARATOR = ';';

function readCell(row: Record<string, unknown>, key: string): unknown {
  const value = row[key];
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  }
  if (typeof value === 'number') return String(value); // Excel turns phone numbers into numbers
  return value;
}

/** Turns "vip; newsletter" into ["vip", "newsletter"]; keeps arrays (JSON) as they are. */
function readTags(value: unknown): unknown {
  if (typeof value === 'string') {
    return value
      .split(TAG_SEPARATOR)
      .map((tag) => tag.trim())
      .filter((tag) => tag !== '');
  }
  return value ?? [];
}

/**
 * Validates raw rows with the SAME Zod schema the create endpoint uses (Step 179).
 * Each bad row becomes an error with its row number; good rows go to `valid`.
 * It never throws for a bad row.
 *
 * @param firstDataRow the row number of rows[0] in the original file
 *   (2 for CSV/Excel because row 1 is the header, 1 for JSON).
 */
export function validateRawRows(rows: unknown[], firstDataRow: number): ImportResult {
  const valid: RecipientInput[] = [];
  const errors: RowError[] = [];

  rows.forEach((raw, index) => {
    const row = firstDataRow + index;

    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      errors.push({ row, message: 'Row is not an object' });
      return;
    }
    const record = raw as Record<string, unknown>;

    const parsed = createRecipientSchema.safeParse({
      name: readCell(record, 'name'),
      email: readCell(record, 'email'),
      phone: readCell(record, 'phone'),
      tags: readTags(record.tags),
    });

    if (parsed.success) {
      valid.push({ ...parsed.data, row });
    } else {
      const message = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'row'}: ${issue.message}`)
        .join('; ');
      errors.push({ row, message });
    }
  });

  return { valid, errors };
}
