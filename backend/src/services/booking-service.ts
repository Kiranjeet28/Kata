import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { env } from '../config/env';
import type { Booking } from '../types/booking';
import { HttpError } from '../utils/http-error';

const eventSchema = z.object({
  id: z.string(),
  date: z.string(),
  price: z.number(),
  available_seats: z.number().optional(),
});

const bookingSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  event_id: z.string(),
  quantity: z.number(),
  total_price: z.number(),
  booking_date: z.string(),
  status: z.literal('confirmed'),
});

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
  userId: string,
  accessToken: string,
): Promise<Booking> => {
  const client = createBookingClient(accessToken);
  const { data: event, error: eventError } = await client
    .from('events')
    .select('id, date, price, available_seats')
    .eq('id', input.eventId)
    .maybeSingle();

  if (eventError) {
    throw eventError;
  }
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  const parsedEvent = eventSchema.parse(event);
  if (new Date(parsedEvent.date).getTime() <= Date.now()) {
    throw new HttpError(400, 'Cannot book tickets for a past event');
  }
  if (parsedEvent.available_seats === undefined) {
    throw new HttpError(400, 'Event does not have available seat information');
  }
  if (input.quantity > parsedEvent.available_seats) {
    throw new HttpError(400, 'Requested quantity exceeds available seats');
  }

  const bookingRecord = {
    user_id: userId,
    event_id: parsedEvent.id,
    quantity: input.quantity,
    total_price: parsedEvent.price * input.quantity,
    booking_date: new Date().toISOString(),
    status: 'confirmed',
  };

  const { data: booking, error: bookingError } = await client
    .from('bookings')
    .insert(bookingRecord)
    .select()
    .single();

  if (bookingError) {
    throw bookingError;
  }

  const { error: updateError } = await client
    .from('events')
    .update({ available_seats: parsedEvent.available_seats - input.quantity })
    .eq('id', parsedEvent.id);

  if (updateError) {
    throw updateError;
  }

  return bookingSchema.parse(booking);
};
