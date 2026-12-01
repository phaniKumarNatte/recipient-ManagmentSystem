import { apiClient } from './client';
import type { ApiSuccess, Paginated } from '../types/api.types';
import type {
  CreateRecipientInput,
  Recipient,
  RecipientListQuery,
  UpdateRecipientInput,
} from '../types/recipient.types';

/** Removes empty values so the URL stays clean: ?page=1&limit=10 instead of ?search=&tag= */
function cleanParams(query: object): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'number' || (typeof value === 'string' && value !== '')) {
      params[key] = value;
    }
  }
  return params;
}

/**
 * GET /recipients (Steps 120, 128, 135).
 * `signal` lets the caller cancel an outdated request (Step 136).
 */
export async function listRecipients(
  query: RecipientListQuery,
  signal?: AbortSignal,
): Promise<Paginated<Recipient>> {
  const response = await apiClient.get<ApiSuccess<Paginated<Recipient>>>('/recipients', {
    params: cleanParams(query),
    signal,
  });
  return response.data.data;
}

/** GET /recipients/:id (Step 144) */
export async function getRecipient(id: string, signal?: AbortSignal): Promise<Recipient> {
  const response = await apiClient.get<ApiSuccess<Recipient>>(
    `/recipients/${encodeURIComponent(id)}`,
    { signal },
  );
  return response.data.data;
}

/** GET /recipients/tags — every tag in use, for the filter dropdown (Step 140). */
export async function getRecipientTags(): Promise<string[]> {
  const response = await apiClient.get<ApiSuccess<string[]>>('/recipients/tags');
  return response.data.data;
}

/** POST /recipients (Step 108) */
export async function createRecipient(input: CreateRecipientInput): Promise<Recipient> {
  const response = await apiClient.post<ApiSuccess<Recipient>>('/recipients', input);
  return response.data.data;
}

/** DELETE /recipients/:id — soft delete (Step 153). */
export async function deleteRecipient(id: string): Promise<void> {
  await apiClient.delete(`/recipients/${encodeURIComponent(id)}`);
}

/** PATCH /recipients/:id — send only the changed fields (Step 149). */
export async function updateRecipient(id: string, changes: UpdateRecipientInput): Promise<Recipient> {
  const response = await apiClient.patch<ApiSuccess<Recipient>>(
    `/recipients/${encodeURIComponent(id)}`,
    changes,
  );
  return response.data.data;
}
