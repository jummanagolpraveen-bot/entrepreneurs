import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  validatedQuery?: unknown;
}

export function createAuthMiddleware(jwtSecret: string) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new AppError(401, 'UNAUTHORIZED', 'Missing or invalid authorization token.'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(new AppError(401, 'UNAUTHORIZED', 'Missing or invalid authorization token.'));
      return;
    }

    try {
      const payload = jwt.verify(token, jwtSecret) as { sub?: string };
      if (!payload.sub) {
        next(new AppError(401, 'UNAUTHORIZED', 'Invalid token payload.'));
        return;
      }
      req.userId = payload.sub;
      next();
    } catch {
      next(new AppError(401, 'UNAUTHORIZED', 'Token is invalid or expired.'));
    }
  };
}
