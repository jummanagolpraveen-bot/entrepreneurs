import { z } from 'zod';

export const customerGroupSchema = z.enum([
  "Men's wear",
  "Women's wear",
  'Kids',
  'Bridal',
  'Other',
]);

export const createCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required.').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  group: customerGroupSchema,
  agreedToOffers: z.boolean(),
});

export const updateCustomerSchema = z
  .object({
    name: z.string().trim().min(1, 'Customer name cannot be empty.').max(100).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.')
      .optional(),
    group: customerGroupSchema.optional(),
    agreedToOffers: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });
