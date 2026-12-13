import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { env } from '../config/env';
import type { Booking } from '../types/booking';
import type { BookingHold } from '../types/booking-hold';
import { EVENT_CATEGORIES } from '../types/event';
import { HttpError } from '../utils/http-error';

const bookedEventSchema = z.object({
  name: z.string(),
  date: z.string(),
  eventCode: z.string().optional(),
  venue: z.string().optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
});

const bookingSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  event_id: z.string(),
  quantity: z.number(),
  total_price: z.number(),
  booking_date: z.string(),
  status: z.enum(['confirmed', 'cancelled']),
  user_name: z.string().nullish(),
  event_snapshot: bookedEventSchema.nullish(),
  event: bookedEventSchema.nullish(),
}).transform(({ user_name, event_snapshot, event, ...booking }) => {
  const details = event_snapshot ?? event ?? undefined;
  return {
    ...booking,
    userId: booking.user_id,
    userName: user_name ?? undefined,
    eventId: booking.event_id,
    eventCode: details?.eventCode,
    eventName: details?.name,
    venue: details?.venue,
    category: details?.category,
    eventDateTime: details?.date,
    tickets: booking.quantity,
    unitPrice: booking.total_price / booking.quantity,
    totalPrice: booking.total_price,
    bookedAt: booking.booking_date,
    event: details,
    currentEventDateTime: event?.date,
  };
});

const bookingHoldSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  event_id: z.string(),
  quantity: z.number(),
  expires_at: z.string(),
  status: z.literal('held'),
});

const cancellationErrors: Record<
  string,
  { statusCode: number; message: string }
> = {
  P1001: { statusCode: 404, message: 'Booking not found' },
  P1002: { statusCode: 403, message: 'Cannot cancel another user booking' },
  P1003: {
    statusCode: 400,
    message: 'Cannot cancel a booking after the event has started',
  },
  P1004: {
    statusCode: 409,
    message: 'Booking has already been cancelled or is not confirmed',
  },
  P1005: { statusCode: 404, message: 'Event not found' },
  P1006: {
    statusCode: 409,
    message: 'Booking changed during cancellation; please retry',
  },
  P1007: { statusCode: 401, message: 'Authentication required' },
};

const createBookingClient = (accessToken: string) =>
  createClient(
    env.SUPABASE_URL,
    env.SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    },
  );

const throwBookingRpcError = (
  error: { message: string },
  invalidRequestMessages: readonly string[],
): never => {
  if (
    invalidRequestMessages.some((message) => error.message.includes(message))
  ) {
    throw new HttpError(400, error.message);
  }
  throw error;
};

export const createTicketBooking = async (
  input: { eventId: string; quantity: number },
  accessToken: string,
  idempotencyKey?: string,
): Promise<Booking> => {
  const client = createBookingClient(accessToken);
  const { data: booking, error } = await client.rpc('book_tickets', {
    p_event_id: input.eventId,
    p_quantity: input.quantity,
    p_idempotency_key: idempotencyKey ?? null,
  });

  if (error) {
    throwBookingRpcError(error, ['past event', 'available seats', 'quantity']);
  }
  if (!booking) {
    throw new HttpError(500, 'Booking transaction did not return a result');
  }

  return bookingSchema.parse(booking);
};

export const createTicketHold = async (
  input: { eventId: string; quantity: number },
  accessToken: string,
): Promise<BookingHold> => {
  const client = createBookingClient(accessToken);
  const { data: hold, error } = await client.rpc('hold_tickets', {
    p_event_id: input.eventId,
    p_quantity: input.quantity,
  });

  if (error) {
    throwBookingRpcError(error, ['past event', 'available seats', 'quantity']);
  }
  if (!hold) {
    throw new HttpError(500, 'Seat hold transaction did not return a result');
  }

  return bookingHoldSchema.parse(hold);
};

export const confirmTicketHold = async (
  holdId: string,
  accessToken: string,
): Promise<Booking> => {
  const client = createBookingClient(accessToken);
  const { data: booking, error } = await client.rpc('confirm_ticket_hold', {
    p_hold_id: holdId,
  });

  if (error) {
    throwBookingRpcError(error, [
      'expired',
      'hold',
      'past event',
      'available seats',
    ]);
  }
  if (!booking) {
    throw new HttpError(500, 'Hold confirmation did not return a booking');
  }

  return bookingSchema.parse(booking);
};

export const cancelTicketHold = async (
  holdId: string,
  accessToken: string,
): Promise<void> => {
  const client = createBookingClient(accessToken);
  const { error } = await client.rpc('cancel_ticket_hold', {
    p_hold_id: holdId,
  });

  if (error) {
    throwBookingRpcError(error, ['hold', 'expired']);
  }
};

export const getMyBookings = async (
  userId: string,
  accessToken: string,
): Promise<Booking[]> => {
  const client = createBookingClient(accessToken);
  const { data, error } = await client
    .from('bookings')
    .select('id, user_id, event_id, quantity, total_price, booking_date, status, user_name, event_snapshot, event:events(name,date,eventCode:event_code,venue,category)')
    .eq('user_id', userId)
    .order('booking_date', { ascending: false });

  if (error) {
    throw error;
  }

  return z.array(bookingSchema).parse(data ?? []);
};

export const cancelBooking = async (
  bookingId: string,
  accessToken: string,
): Promise<Booking> => {
  const client = createBookingClient(accessToken);
  const { data, error } = await client.rpc('cancel_booking', {
    p_booking_id: bookingId,
  });

  if (error) {
    const cancellationError = cancellationErrors[error.code];
    if (cancellationError) {
      throw new HttpError(
        cancellationError.statusCode,
        cancellationError.message,
      );
    }
    throw error;
  }
  if (!data) {
    throw new HttpError(404, 'Booking not found');
  }

  return bookingSchema.parse(data);
};
