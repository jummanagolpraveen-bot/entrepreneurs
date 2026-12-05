import { z } from 'zod';
import { PRESET_CATEGORY_COLORS } from '../types.js';

const colorEnum = z.enum(PRESET_CATEGORY_COLORS, {
  errorMap: () => ({ message: 'Choose one of the 8 preset category colors.' }),
});

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name must be 1 to 30 characters.')
    .max(30, 'Category name must be 1 to 30 characters.'),
  color: colorEnum.default(PRESET_CATEGORY_COLORS[0]),
});

export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Category name must be 1 to 30 characters.')
      .max(30, 'Category name must be 1 to 30 characters.')
      .optional(),
    color: colorEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide name or color to update.',
  });

export const deleteCategoryQuerySchema = z.object({
  reassignTo: z.string().uuid('Invalid reassignTo category ID.').optional(),
});
