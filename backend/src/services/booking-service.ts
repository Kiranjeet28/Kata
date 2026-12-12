import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { env } from '../config/env';
import type { Booking } from '../types/booking';
import type { BookingHold } from '../types/booking-hold';
import { HttpError } from '../utils/http-error';

const bookingSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  event_id: z.string(),
  quantity: z.number(),
  total_price: z.number(),
  booking_date: z.string(),
  status: z.enum(['confirmed', 'cancelled']),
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
    if (
      error.message?.includes('past event') ||
      error.message?.includes('available seats') ||
      error.message?.includes('quantity')
    ) {
      throw new HttpError(400, error.message);
    }
    throw error;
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
    if (
      error.message?.includes('past event') ||
      error.message?.includes('available seats') ||
      error.message?.includes('quantity')
    ) {
      throw new HttpError(400, error.message);
    }
    throw error;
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
    if (
      error.message?.includes('expired') ||
      error.message?.includes('hold') ||
      error.message?.includes('past event') ||
      error.message?.includes('available seats')
    ) {
      throw new HttpError(400, error.message);
    }
    throw error;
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
    if (
      error.message?.includes('hold') ||
      error.message?.includes('expired')
    ) {
      throw new HttpError(400, error.message);
    }
    throw error;
  }
};

export const getMyBookings = async (
  userId: string,
  accessToken: string,
): Promise<Booking[]> => {
  const client = createBookingClient(accessToken);
  const { data, error } = await client
    .from('bookings')
    .select('id, user_id, event_id, quantity, total_price, booking_date, status')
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
