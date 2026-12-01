import { z } from 'zod';

/**
 * Login form rules (Steps 24–28).
 * Login rules are intentionally lenient (only "at least 8 characters"):
 * strong-password rules belong to registration, not to login.
 */
export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters'),
});

/** The form values type is inferred from the schema, so rules and types never drift apart. */
export type LoginFormValues = z.infer<typeof loginSchema>;
