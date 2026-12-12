import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { HttpError } from '../utils/http-error';
import {
  createEvent as createEventRecord,
  deleteEvent as deleteEventRecord,
  getUpcomingEvents,
  updateEvent as updateEventRecord,
} from '../services/event-service';

const eventInputSchema = z.object({
  name: z.string().min(1),
  venue: z.string().min(1),
  category: z.string().min(1),
  date: z.string().min(1),
  price: z.number(),
});

const eventFiltersSchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
});

const getAccessToken = (req: Request): string => {
  const token = req.header('authorization')?.match(/^Bearer\s+(\S+)$/)?.[1];
  if (!token) {
    throw new HttpError(401, 'Authentication required');
  }
  return token;
};

export const listEvents: RequestHandler = async (req, res) => {
  const result = eventFiltersSchema.safeParse(req.query);
  if (!result.success) {
    throw new HttpError(400, 'Invalid event filters');
  }

  const events = await getUpcomingEvents(result.data);
  res.status(200).json({ events });
};

export const addEvent: RequestHandler = async (req, res) => {
  const result = eventInputSchema.safeParse(req.body);
  if (!result.success) {
    throw new HttpError(400, 'Invalid event data');
  }

  const event = await createEventRecord(result.data, getAccessToken(req));
  res.status(201).json({ event });
};

export const editEvent: RequestHandler<{ id: string }> = async (req, res) => {
  const result = eventInputSchema.partial().safeParse(req.body);
  if (!result.success) {
    throw new HttpError(400, 'Invalid event data');
  }

  const event = await updateEventRecord(
    req.params.id,
    result.data,
    getAccessToken(req),
  );
  res.status(200).json({ event });
};

export const removeEvent: RequestHandler<{ id: string }> = async (req, res) => {
  await deleteEventRecord(req.params.id, getAccessToken(req));
  res.status(204).end();
};
