import { z } from 'zod';
import { isoDateSchema, monthSchema, positiveIntRupees } from './common.schema.js';

export const listExpensesQuerySchema = z.object({
  month: monthSchema.optional(),
});

export const expenseSummaryQuerySchema = z.object({
  month: monthSchema.optional(),
});

export const yearlyReportQuerySchema = z.object({
  year: z
    .string()
    .regex(/^\d{4}$/, 'Year must be in YYYY format.')
    .optional(),
});

export const createExpenseSchema = z
  .object({
    label: z.string().trim().min(1, 'Expense label is required.').max(120),
    amount: positiveIntRupees,
    categoryId: z.string().uuid('Invalid category ID.').optional(),
    category: z.string().trim().min(1).max(30).optional(),
    date: isoDateSchema,
  })
  .refine((d) => Boolean(d.categoryId || d.category), {
    message: 'Category is required.',
    path: ['categoryId'],
  });

export const updateExpenseSchema = z
  .object({
    label: z.string().trim().min(1, 'Expense label cannot be empty.').max(120).optional(),
    amount: positiveIntRupees.optional(),
    categoryId: z.string().uuid('Invalid category ID.').optional(),
    category: z.string().trim().min(1).max(30).optional(),
    date: isoDateSchema.optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one field to update.',
  });
