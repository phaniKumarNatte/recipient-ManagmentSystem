import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { CHANNELS } from '../../shared/types/channel';

/** POST /api/messages/send body (Step 199). */
export const sendMessageSchema = z.object({
  recipientIds: z
    .array(z.string().refine((id) => isValidObjectId(id), 'Invalid recipient id'))
    .min(1, 'Select at least one recipient')
    .max(100, 'You can send to at most 100 recipients at once')
    .transform((ids) => [...new Set(ids)]), // the same id twice → send once
  channel: z.enum(CHANNELS),
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .max(1000, 'Message must be at most 1000 characters'),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
