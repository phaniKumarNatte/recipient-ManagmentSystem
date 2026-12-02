import { apiClient } from './client';
import type { ApiSuccess } from '../types/api.types';
import type { ConsentMap } from '../types/consent.types';
import type { Channel } from '../types/message.types';

/** GET /recipients/:id/consents (Step 218) */
export async function getConsents(recipientId: string): Promise<ConsentMap> {
  const response = await apiClient.get<ApiSuccess<ConsentMap>>(
    `/recipients/${encodeURIComponent(recipientId)}/consents`,
  );
  return response.data.data;
}

/** PUT /recipients/:id/consents/:channel (Step 218) */
export async function setConsent(recipientId: string, channel: Channel, optedIn: boolean): Promise<ConsentMap> {
  const response = await apiClient.put<ApiSuccess<ConsentMap>>(
    `/recipients/${encodeURIComponent(recipientId)}/consents/${channel}`,
    { optedIn },
  );
  return response.data.data;
}
