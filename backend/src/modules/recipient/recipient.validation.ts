import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { CHANNELS } from '../../shared/types/channel';

/*
 * All recipient input rules in ONE place (Step 160).
 * Before (step0) these lived inside the controller, and the id check was copied three times.
 */

const PHONE_PATTERN = /^\+?[1-9]\d{7,14}$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const nameRule = z.string().trim().min(2).max(100);
const emailRule = z.string().trim().toLowerCase().email();
const phoneRule = z.string().trim().regex(PHONE_PATTERN, 'Invalid phone number');
const tagsRule = z.array(z.string().trim().min(1).max(30)).max(10);

export const createRecipientSchema = z.object({
  name: nameRule,
  email: emailRule,
  phone: phoneRule.optional(),
  tags: tagsRule.default([]),
});

export const updateRecipientSchema = z
  .object({
    name: nameRule,
    email: emailRule,
    // An empty string means "remove the phone number".
    phone: z.union([z.literal(''), phoneRule]),
    tags: tagsRule,
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'Send at least one field to update' });

export const listRecipientsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    tag: z.string().trim().toLowerCase().max(30).optional(),
    createdFrom: z.string().regex(DATE_ONLY, 'Use the format YYYY-MM-DD').optional(),
    createdTo: z.string().regex(DATE_ONLY, 'Use the format YYYY-MM-DD').optional(),
  })
  .refine(
    (query) => !query.createdFrom || !query.createdTo || query.createdFrom <= query.createdTo,
    {
      message: 'createdFrom must be on or before createdTo',
      path: ['createdFrom'],
    },
  );

export const recipientIdParamsSchema = z.object({
  id: z.string().refine((id) => isValidObjectId(id), 'Invalid recipient id'),
});

/** /api/recipients/:id/consents/:channel (Step 217) */
export const consentParamsSchema = recipientIdParamsSchema.extend({ channel: z.enum(CHANNELS) });
export const setConsentBodySchema = z.object({ optedIn: z.boolean() });

// Types come FROM the schemas, so rules and types can never disagree.
export type CreateRecipientInput = z.infer<typeof createRecipientSchema>;
export type UpdateRecipientInput = z.infer<typeof updateRecipientSchema>;
export type ListRecipientsQuery = z.infer<typeof listRecipientsQuerySchema>;
export type RecipientIdParams = z.infer<typeof recipientIdParamsSchema>;
export type ConsentParams = z.infer<typeof consentParamsSchema>;
export type SetConsentBody = z.infer<typeof setConsentBodySchema>;
