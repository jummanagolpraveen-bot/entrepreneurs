import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { ExpenseService } from '../services/expense.service.js';

export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = (req.validatedQuery as { month?: string }) ?? {};
      const expenses = await this.expenseService.listExpenses(
        req.userId!,
        query.month,
      );
      res.status(200).json({ expenses });
    } catch (err) {
      next(err);
    }
  };

  summary = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = (req.validatedQuery as { month?: string }) ?? {};
      const summary = await this.expenseService.getMonthlySummary(
        req.userId!,
        query.month,
      );
      res.status(200).json(summary);
    } catch (err) {
      next(err);
    }
  };

  yearly = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = (req.validatedQuery as { year?: string }) ?? {};
      const report = await this.expenseService.getYearlyReport(
        req.userId!,
        query.year,
      );
      res.status(200).json(report);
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
      const expense = await this.expenseService.createExpense(req.userId!, req.body);
      res.status(201).json({ expense });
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
      const expense = await this.expenseService.updateExpense(
        req.userId!,
        String(req.params.id),
        req.body,
      );
      res.status(200).json({ expense });
    } catch (err) {
      next(err);
    }
  };

  remove = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.expenseService.deleteExpense(req.userId!, String(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
