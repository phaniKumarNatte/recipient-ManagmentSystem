import { RecipientModel } from '../../src/modules/recipient/recipient.model';

/**
 * Test data factories (Step 223): build valid data with sensible defaults, and override
 * only what a test cares about. Tests stay short and focused on what they check.
 */
let counter = 0;

export interface RecipientOverrides {
  name?: string;
  email?: string;
  phone?: string;
  tags?: string[];
  isDeleted?: boolean;
  createdAt?: Date;
}

export function buildRecipient(overrides: RecipientOverrides = {}) {
  counter += 1;
  return {
    name: `Test Person ${counter}`,
    email: `person${counter}@example.com`,
    tags: [],
    ...overrides,
  };
}

/** Inserts one recipient directly in the test database and returns its id. */
export async function createRecipient(overrides: RecipientOverrides = {}): Promise<string> {
  const doc = await RecipientModel.create(buildRecipient(overrides));
  return doc.id as string;
}

/** Inserts `count` recipients; returns their ids in creation order. */
export async function createRecipients(
  count: number,
  overrides: RecipientOverrides = {},
): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < count; i += 1) ids.push(await createRecipient(overrides));
  return ids;
}
