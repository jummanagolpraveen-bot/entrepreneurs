import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { AuthService } from '../services/auth.service.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  signup = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.authService.signup(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.authService.login(req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  me = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = await this.authService.getMe(req.userId!);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  };

  updateMe = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = await this.authService.updateLanguage(
        req.userId!,
        req.body.language,
      );
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  };

  deleteMe = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.authService.deleteMe(req.userId!, req.body.password);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
