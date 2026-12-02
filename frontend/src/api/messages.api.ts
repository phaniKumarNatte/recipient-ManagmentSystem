import { apiClient } from './client';
import type { ApiSuccess } from '../types/api.types';
import type { RecipientSendResult, SendMessageRequest } from '../types/message.types';

/** POST /messages/send (Step 201) */
export async function sendMessage(request: SendMessageRequest): Promise<RecipientSendResult[]> {
  const response = await apiClient.post<ApiSuccess<{ results: RecipientSendResult[] }>>(
    '/messages/send',
    request,
  );
  return response.data.data.results;
}
