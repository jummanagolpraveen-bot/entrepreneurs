import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { ShopService } from '../services/shop.service.js';

export class ShopController {
  constructor(private readonly shopService: ShopService) {}

  getShop = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const shop = await this.shopService.getShop(req.userId!);
      res.status(200).json({ shop });
    } catch (err) {
      next(err);
    }
  };

  updateShop = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const shop = await this.shopService.updateShop(req.userId!, req.body);
      res.status(200).json({ shop });
    } catch (err) {
      next(err);
    }
  };
}
