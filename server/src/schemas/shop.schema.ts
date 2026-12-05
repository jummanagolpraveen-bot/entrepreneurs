import { z } from 'zod';
import { nonNegativeIntRupees } from './common.schema.js';

export const updateShopSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Shop name must be between 2 and 60 characters.')
      .max(60, 'Shop name must be between 2 and 60 characters.'),
    type: z.enum(['clothes', 'grocery', 'salon', 'other'], {
      errorMap: () => ({
        message: 'Shop type must be clothes, grocery, salon, or other.',
      }),
    }),
    customType: z.string().trim().nullable().optional(),
    openingBalance: nonNegativeIntRupees,
  })
  .superRefine((data, ctx) => {
    if (data.type === 'other') {
      const val = (data.customType ?? '').trim();
      if (val.length < 2 || val.length > 40) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customType'],
          message: 'Please describe your shop type (2 to 40 characters).',
        });
      }
    }
  });
