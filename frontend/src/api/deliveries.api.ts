import { apiClient } from './client';
import type { ApiSuccess, Paginated } from '../types/api.types';
import type { DeliveryListQuery, DeliveryLog } from '../types/delivery.types';

/** GET /deliveries (Step 206). Empty filters are left out of the URL. */
export async function listDeliveries(
  query: DeliveryListQuery,
  signal?: AbortSignal,
): Promise<Paginated<DeliveryLog>> {
  const params: Record<string, string | number> = { page: query.page, limit: query.limit };
  if (query.channel) params.channel = query.channel;
  if (query.status) params.status = query.status;
  if (query.recipientId) params.recipientId = query.recipientId;

  const response = await apiClient.get<ApiSuccess<Paginated<DeliveryLog>>>('/deliveries', { params, signal });
  return response.data.data;
}
