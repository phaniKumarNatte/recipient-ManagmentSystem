import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { badRequest } from '../utils/ApiError';

interface RequestSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Validation middleware factory (Step 160).
 * Runs BEFORE the controller. If the input is invalid the controller never runs;
 * if it is valid, req.body / req.query / req.params are replaced with the parsed
 * (trimmed, lower-cased, defaulted, coerced) values.
 */
export function validate(schemas: RequestSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        const flat = result.error.flatten();
        const details =
          Object.keys(flat.fieldErrors).length > 0 ? flat.fieldErrors : { _form: flat.formErrors };
        const message = part === 'params' ? 'Invalid recipient id' : 'Invalid input';
        next(badRequest(message, details));
        return;
      }

      // req.query is a getter in some Express versions, so define it instead of assigning.
      Object.defineProperty(req, part, { value: result.data, writable: true, configurable: true });
    }
    next();
  };
}
