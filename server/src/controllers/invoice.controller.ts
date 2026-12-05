import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type {
  InvoiceService,
  InvoiceStatusFilter,
} from '../services/invoice.service.js';

export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = (req.validatedQuery as { status?: InvoiceStatusFilter }) ?? {};
      const invoices = await this.invoiceService.listInvoices(
        req.userId!,
        query.status ?? 'all',
      );
      res.status(200).json({ invoices });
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
      const invoice = await this.invoiceService.createInvoice(req.userId!, req.body);
      res.status(201).json({ invoice });
    } catch (err) {
      next(err);
    }
  };

  markPaid = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const invoice = await this.invoiceService.markInvoicePaid(
        req.userId!,
        String(req.params.id),
      );
      res.status(200).json({ invoice });
    } catch (err) {
      next(err);
    }
  };
}
