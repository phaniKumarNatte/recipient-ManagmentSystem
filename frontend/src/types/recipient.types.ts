/** A recipient as returned by the API (Step 93). */
export interface Recipient {
  id: string;
  name: string;
  email: string;
  phone?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

/** What the create form sends to the API. */
export interface CreateRecipientInput {
  name: string;
  email: string;
  phone?: string;
  tags: string[];
}

/** PATCH sends only the fields that changed (Step 147). */
export type UpdateRecipientInput = Partial<CreateRecipientInput>;
