import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { DashboardService } from '../services/dashboard.service.js';

export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  summary = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const summary = await this.dashboardService.getSummary(req.userId!);
      res.status(200).json(summary);
    } catch (err) {
      next(err);
    }
  };
}
