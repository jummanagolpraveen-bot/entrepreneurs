import { z } from 'zod';
import { isoDateSchema, positiveIntRupees } from './common.schema.js';

export const listInvoicesQuerySchema = z.object({
  status: z.enum(['all', 'unpaid', 'overdue', 'paid']).default('all'),
});

export const createInvoiceSchema = z.object({
  customerName: z.string().trim().min(1, 'Customer name is required.').max(100),
  amount: positiveIntRupees,
  dueDate: isoDateSchema,
  note: z.string().trim().max(300).nullable().optional(),
});
