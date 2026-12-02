/** A recipient as the rest of the app sees it: a plain object, not a Mongoose document. */
export interface Recipient {
  id: string;
  name: string;
  email: string;
  phone?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

/** Data needed to store a new recipient (already validated and normalized). */
export interface NewRecipientData {
  name: string;
  email: string;
  phone?: string;
  tags: string[];
}

/** Changes to apply to a recipient. `phone: null` means "remove the phone". */
export interface RecipientChanges {
  name?: string;
  email?: string;
  phone?: string | null;
  tags?: string[];
}

/** What the list can be filtered by (search, tag, created-at range). */
export interface RecipientListFilter {
  search?: string;
  tag?: string;
  createdFrom?: string;
  createdTo?: string;
}

export interface PageOptions {
  skip: number;
  limit: number;
}

export interface RecipientPageResult {
  items: Recipient[];
  total: number;
}
