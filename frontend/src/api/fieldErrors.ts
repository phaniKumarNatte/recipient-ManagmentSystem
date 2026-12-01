import { getApiErrorBody } from './errors';

/**
 * Reads the backend's 400 `details` (Zod's flatten().fieldErrors: { field: string[] })
 * and returns the first message per field (Step 110).
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  const body = getApiErrorBody(error);
  const details = body?.error.details;
  if (body?.error.code !== 'VALIDATION_ERROR' || typeof details !== 'object' || details === null) {
    return {};
  }

  const result: Record<string, string> = {};
  for (const [field, messages] of Object.entries(details)) {
    if (Array.isArray(messages) && typeof messages[0] === 'string') {
      result[field] = messages[0];
    }
  }
  return result;
}
