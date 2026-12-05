import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { AppError } from './errorHandler.js';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const fields: Record<string, string> = {};

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const key = issue.path.join('.') || 'params';
          fields[key] = issue.message;
        }
      } else {
        req.params = result.data as Record<string, string>;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const key = issue.path.join('.') || 'query';
          fields[key] = issue.message;
        }
      } else {
        (req as Request & { validatedQuery?: unknown }).validatedQuery = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const key = issue.path.join('.') || 'body';
          fields[key] = issue.message;
        }
      } else {
        req.body = result.data;
      }
    }

    if (Object.keys(fields).length > 0) {
      next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          'Please check the highlighted fields.',
          fields,
        ),
      );
      return;
    }

    next();
  };
}
