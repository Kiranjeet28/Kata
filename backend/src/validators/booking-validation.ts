import { z } from 'zod';

export const bookingInputSchema = z.object({
  eventId: z.string().trim().min(1),
  quantity: z.number().int().positive(),
});
