import { z } from 'zod';

export const eventInputSchema = z.object({
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  category: z.string().trim().min(1),
  date: z.string().min(1),
  price: z.number().nonnegative(),
});

export const eventUpdateSchema = eventInputSchema.partial();

export const eventFiltersSchema = z
  .object({
    name: z.string().optional(),
    venue: z.string().optional(),
    category: z.string().optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    sortBy: z.enum(['date', 'name', 'price']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined ||
      maxPrice === undefined ||
      minPrice <= maxPrice,
    { path: ['maxPrice'], message: 'Maximum price must not be below minimum price' },
  );
