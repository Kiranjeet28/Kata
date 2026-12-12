import type { Request, RequestHandler } from 'express';
import { HttpError } from '../utils/http-error';
import {
  cancelTicketHold,
  confirmTicketHold,
  createTicketBooking,
  createTicketHold,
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
