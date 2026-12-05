import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { OfferService } from '../services/offer.service.js';

export class OfferController {
  constructor(private readonly offerService: OfferService) {}

  list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const offerLogs = await this.offerService.listOfferLogs(req.userId!);
      res.status(200).json({ offerLogs });
    } catch (err) {
      next(err);
    }
  };

  create = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const offerLog = await this.offerService.createOfferLog(req.userId!, req.body);
      res.status(201).json({ offerLog });
    } catch (err) {
      next(err);
    }
  };
}
