import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { HttpError } from '../utils/http-error';
import {
  cancelTicketHold,
  cancelBooking as cancelTicketBooking,
  confirmTicketHold,
  createTicketBooking,
  createTicketHold,
  getMyBookings,
} from '../services/booking-service';
import { bookingInputSchema } from '../validators/booking-validation';

const getAccessToken = (req: Request): string => {
  const token = req.header('authorization')?.match(/^Bearer\s+(\S+)$/)?.[1];
  if (!token) {
    throw new HttpError(401, 'Authentication required');
  }
  return token;
};

export const createBooking: RequestHandler = async (req, res) => {
  const result = bookingInputSchema.safeParse(req.body);
  if (!result.success) {
    throw new HttpError(400, 'Invalid booking request');
  }
  if (!req.authUser) {
    throw new HttpError(401, 'Authentication required');
  }

  const booking = await createTicketBooking(
    result.data,
    getAccessToken(req),
    req.header('Idempotency-Key'),
  );
  res.status(201).json({ booking });
};

export const createHold: RequestHandler = async (req, res) => {
  const result = bookingInputSchema.safeParse(req.body);
  if (!result.success) {
    throw new HttpError(400, 'Invalid ticket hold request');
  }

  const hold = await createTicketHold(result.data, getAccessToken(req));
  res.status(201).json({ hold });
};

export const confirmHold: RequestHandler<{ holdId: string }> = async (
  req,
  res,
) => {
  const booking = await confirmTicketHold(
    req.params.holdId,
    getAccessToken(req),
  );
  res.status(201).json({ booking });
};

export const cancelHold: RequestHandler<{ holdId: string }> = async (
  req,
  res,
) => {
  await cancelTicketHold(req.params.holdId, getAccessToken(req));
  res.status(204).end();
};

export const createEventBooking: RequestHandler<{ id: string }> = async (
  req,
  res,
) => {
  const result = z
    .object({ tickets: z.number().int().positive() })
    .safeParse(req.body);
  if (!result.success) {
    throw new HttpError(400, 'Invalid ticket quantity');
  }
  if (!req.authUser) {
    throw new HttpError(401, 'Authentication required');
  }

  const booking = await createTicketBooking(
    { eventId: req.params.id, quantity: result.data.tickets },
    getAccessToken(req),
    req.header('Idempotency-Key'),
  );
  res.status(201).json({ booking });
};

export const listMyBookings: RequestHandler = async (req, res) => {
  if (!req.authUser) {
    throw new HttpError(401, 'Authentication required');
  }

  const bookings = await getMyBookings(
    req.authUser.id,
    getAccessToken(req),
  );
  res.status(200).json({ bookings });
};

export const cancelBooking: RequestHandler<{ id: string }> = async (
  req,
  res,
) => {
  const booking = await cancelTicketBooking(
    req.params.id,
    getAccessToken(req),
  );
  res.status(200).json({ booking });
};
