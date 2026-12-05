import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { CustomerService } from '../services/customer.service.js';

export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const customers = await this.customerService.listCustomers(req.userId!);
      res.status(200).json({ customers });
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
      const customer = await this.customerService.createCustomer(
        req.userId!,
        req.body,
      );
      res.status(201).json({ customer });
    } catch (err) {
      next(err);
    }
  };

  update = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const customer = await this.customerService.updateCustomer(
        req.userId!,
        String(req.params.id),
        req.body,
      );
      res.status(200).json({ customer });
    } catch (err) {
      next(err);
    }
  };
}
