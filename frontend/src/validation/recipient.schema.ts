import { z } from 'zod';

export const MAX_TAGS = 10;
export const PHONE_PATTERN = /^\+?[1-9]\d{7,14}$/;

/** Recipient form rules (Step 97). They mirror the backend rules, so users see errors early. */
export const recipientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  // The phone is optional: an empty string means "no phone".
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || PHONE_PATTERN.test(value), {
      message: 'Enter a valid phone number, e.g. +15551234567',
    }),
  tags: z
    .array(z.string().trim().min(1).max(30, 'Each tag must be at most 30 characters'))
    .max(MAX_TAGS, `You can add at most ${MAX_TAGS} tags`),
});

export type RecipientFormValues = z.infer<typeof recipientSchema>;

export const EMPTY_RECIPIENT_FORM: RecipientFormValues = { name: '', email: '', phone: '', tags: [] };
