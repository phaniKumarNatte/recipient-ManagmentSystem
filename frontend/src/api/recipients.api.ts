import { apiClient } from './client';
import type { ApiSuccess } from '../types/api.types';
import type { CreateRecipientInput, Recipient } from '../types/recipient.types';

/** POST /recipients (Step 108) */
export async function createRecipient(input: CreateRecipientInput): Promise<Recipient> {
  const response = await apiClient.post<ApiSuccess<Recipient>>('/recipients', input);
  return response.data.data;
}
