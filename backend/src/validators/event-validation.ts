import { z } from 'zod';
import { EVENT_CATEGORIES } from '../types/event';

export const eventInputSchema = z.object({
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  category: z.enum(EVENT_CATEGORIES),
  date: z.string().refine((date) => Number.isFinite(Date.parse(date))),
  price: z.number().nonnegative(),
  availableSeats: z.number().int().nonnegative(),
});

export const eventUpdateSchema = eventInputSchema.partial();

const calendarDate = z.iso.date();

export const eventFiltersSchema = z
  .object({
    name: z.string().optional(),
    venue: z.string().optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    date: calendarDate.optional(),
    startDate: calendarDate.optional(),
    endDate: calendarDate.optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    sortBy: z.enum(['date', 'name', 'price']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
  .refine(({ startDate, endDate }) => !startDate || !endDate || startDate <= endDate,
    { path: ['endDate'], message: 'End date must not be before start date' })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined ||
      maxPrice === undefined ||
      minPrice <= maxPrice,
    { path: ['maxPrice'], message: 'Maximum price must not be below minimum price' },
  );
