import { ZodSchema, ZodError } from 'zod';
import { Request, Response, NextFunction } from 'express';

/**
 * Express middleware factory that validates req.body against a Zod schema.
 * Returns 400 with structured field errors on failure.
 * On success, replaces req.body with the parsed (coerced + trimmed) data.
 */
export const validate = (schema: ZodSchema) =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = (result.error as ZodError).flatten();
      return res.status(400).json({
        error: 'Validation failed',
        fieldErrors: errors.fieldErrors,
        formErrors: errors.formErrors,
      });
    }
    req.body = result.data;
    next();
  };
