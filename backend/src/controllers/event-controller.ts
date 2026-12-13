import type { RequestHandler } from 'express';
import { z } from 'zod';
import {
  addEventSeats as addSeats,
  createEvent as createEventRecord,
  deleteEvent as deleteEventRecord,
  getUpcomingEvents,
  updateEvent as updateEventRecord,
} from '../services/event-service';
import { getAccessToken } from '../utils/auth-token';
import { HttpError } from '../utils/http-error';
import {
  eventInputSchema,
  eventUpdateSchema,
} from '../validators/event-validation';

function rejectSuppliedEventCode(body: unknown): void {
  if (body && typeof body === 'object' && ('eventCode' in body || 'event_code' in body)) {
    throw new HttpError(400, 'Event codes are generated automatically and cannot be supplied or changed.');
  }
}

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
  rejectSuppliedEventCode(req.body);
  const result = eventInputSchema.safeParse(req.body);
  if (!result.success) {
    throw new HttpError(400, 'Invalid event data');
  }

  const event = await createEventRecord(result.data, getAccessToken(req));
  res.status(201).json({ event });
};

export const editEvent: RequestHandler<{ id: string }> = async (req, res) => {
  rejectSuppliedEventCode(req.body);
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
