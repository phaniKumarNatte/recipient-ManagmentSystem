import { apiClient } from './client';
import type { ApiSuccess, Paginated } from '../types/api.types';
import type {
  CreateRecipientInput,
  Recipient,
  RecipientListQuery,
} from '../types/recipient.types';

/** GET /recipients?page=&limit= (Steps 120, 128) */
export async function listRecipients(query: RecipientListQuery): Promise<Paginated<Recipient>> {
  const response = await apiClient.get<ApiSuccess<Paginated<Recipient>>>('/recipients', {
    params: query,
  });
  return response.data.data;
}

/** POST /recipients (Step 108) */
export async function createRecipient(input: CreateRecipientInput): Promise<Recipient> {
  const response = await apiClient.post<ApiSuccess<Recipient>>('/recipients', input);
  return response.data.data;
}
