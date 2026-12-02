import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { CHANNELS } from '../../shared/types/channel';
import { DELIVERY_STATUSES } from './delivery.types';

/** GET /api/deliveries query (Step 205). */
export const listDeliveriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  channel: z.enum(CHANNELS).optional(),
  status: z.enum(DELIVERY_STATUSES).optional(),
  recipientId: z
    .string()
    .refine((id) => isValidObjectId(id), 'Invalid recipient id')
    .optional(),
});

export type ListDeliveriesQuery = z.infer<typeof listDeliveriesQuerySchema>;
