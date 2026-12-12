import type { Request, RequestHandler } from 'express';
import { HttpError } from '../utils/http-error';
import {
  createEvent as createEventRecord,
  deleteEvent as deleteEventRecord,
  getUpcomingEvents,
  updateEvent as updateEventRecord,
} from '../services/event-service';
import {
  eventInputSchema,
  eventUpdateSchema,
} from '../validators/event-validation';
import { z } from 'zod';
import { addEventSeats as addSeats } from '../services/event-service';

const getAccessToken = (req: Request): string => {
  const token = req.header('authorization')?.match(/^Bearer\s+(\S+)$/)?.[1];
  if (!token) {
    throw new HttpError(401, 'Authentication required');
  }
  return token;
};

export const listEvents: RequestHandler = async (req, res) => {
  const filters = res.locals.eventFilters;
  if (!filters) {
    throw new HttpError(500, 'Event query validation was not applied');
  }

  const result = await getUpcomingEvents(filters);
  res.status(200).json(result);
};

export const searchEvents: RequestHandler = listEvents;

export const addEvent: RequestHandler = async (req, res) => {
  const result = eventInputSchema.safeParse(req.body);
  if (!result.success) {
    throw new HttpError(400, 'Invalid event data');
  }

  const event = await createEventRecord(result.data, getAccessToken(req));
  res.status(201).json({ event });
};

export const editEvent: RequestHandler<{ id: string }> = async (req, res) => {
  const result = eventUpdateSchema.safeParse(req.body);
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

export const addEventSeats: RequestHandler<{ id: string }> = async (req, res) => {
  const result = z.object({ seats: z.number().int().positive() }).safeParse(
    req.body,
  );
  if (!result.success) {
    throw new HttpError(400, 'Invalid seat quantity');
  }

  const event = await addSeats(
    req.params.id,
    result.data.seats,
    getAccessToken(req),
  );
  res.status(200).json({ event });
};
