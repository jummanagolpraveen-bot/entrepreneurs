import { z } from 'zod';

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid resource ID format.'),
});

export const positiveIntRupees = z
  .number({
    required_error: 'Amount is required.',
    invalid_type_error: 'Amount must be a number.',
  })
  .int('Amount must be a whole number of rupees (no decimals).')
  .positive('Amount must be greater than 0.');

export const nonNegativeIntRupees = z
  .number({
    required_error: 'Opening balance is required.',
    invalid_type_error: 'Opening balance must be a number.',
  })
  .int('Opening balance must be a whole number of rupees (no decimals).')
  .min(0, 'Opening balance cannot be negative.');

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.');

export const monthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format.');
