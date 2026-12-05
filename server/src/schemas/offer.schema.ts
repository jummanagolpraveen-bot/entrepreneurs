import { z } from 'zod';

export const createOfferLogSchema = z.object({
  customerId: z.string().uuid('Invalid customer ID format.'),
  message: z.string().trim().min(1, 'Offer message is required.').max(1000),
});
