import type { CreateRecipientInput, Recipient } from '../types/recipient.types';

/** Temporary fake "create" so we can build the form before the API exists (Step 98). */
export async function fakeCreateRecipient(input: CreateRecipientInput): Promise<Recipient> {
  await new Promise((resolve) => setTimeout(resolve, 600));

  if (input.email === 'taken@example.com') {
    throw new Error('A recipient with this email already exists');
  }

  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), ...input, createdAt: now, updatedAt: now };
}
