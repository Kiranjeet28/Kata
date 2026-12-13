import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { env } from '../config/env';
import { HttpError } from '../utils/http-error';
import {
  EVENT_CATEGORIES,
  type Event,
  type EventFilters,
  type EventInput,
  type EventListResponse,
} from '../types/event';

const EVENT_COLUMNS =
  'id, event_code, name, venue, category, date, price, available_seats';

const eventSchema = z.object({
  id: z.string(),
  event_code: z.string(),
  name: z.string(),
  venue: z.string(),
  category: z.enum(EVENT_CATEGORIES),
  date: z.string(),
  price: z.number(),
  available_seats: z.number(),
}).transform(({ event_code, available_seats, ...event }) => ({
  ...event,
  eventCode: event_code,
  availableSeats: available_seats,
}));

const handleEventWriteError = (error: {
  code: string;
  message: string;
}): never => {
  if (
    error.code === '23505' &&
    error.message.includes('events_event_code_unique_idx')
  ) {
    throw new HttpError(409, 'Event code already exists');
  }

  throw error;
};

const createEventsClient = (accessToken?: string) =>
  createClient(
    env.SUPABASE_URL,
    env.SUPABASE_ANON_KEY,
    accessToken
      ? {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        }
      : { auth: { persistSession: false, autoRefreshToken: false } },
  );

export const getUpcomingEvents = async (
  filters: EventFilters,
): Promise<EventListResponse> => {
  const isPaginated = filters.page !== undefined || filters.limit !== undefined;
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  let query = createEventsClient()
    .from('events')
    .select(EVENT_COLUMNS, isPaginated ? { count: 'exact' } : {})
    .gt('date', new Date().toISOString());

  if (filters.name) {
    const name = filters.name.replace(/[\\%_]/g, '\\$&');
    query = query.ilike('name', `%${name}%`);
  }
  if (filters.venue) {
    query = query.eq('venue', filters.venue);
  }
  if (filters.category) {
    query = query.eq('category', filters.category);
  }
  if (filters.date) {
    const start = new Date(`${filters.date}T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    query = query
      .gte('date', start.toISOString())
      .lt('date', end.toISOString());
  }
  if (filters.minPrice !== undefined) {
    query = query.gte('price', filters.minPrice);
  }
  if (filters.startDate) query = query.gte('date', `${filters.startDate}T00:00:00.000Z`);
  if (filters.endDate) {
    const end = new Date(`${filters.endDate}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    query = query.lt('date', end.toISOString());
  }
  if (filters.maxPrice !== undefined) {
    query = query.lte('price', filters.maxPrice);
  }

  if (isPaginated) {
    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1);
  }

  const { data, error, count } = await query.order(
    filters.sortBy ?? 'date',
    { ascending: filters.sortOrder !== 'desc' },
  );
  if (error) {
    throw error;
  }

  const events = z.array(eventSchema).parse(data);
  if (!isPaginated) {
    return { events };
  }
  if (count === null) {
    throw new Error('Event query did not return a result count');
  }

  return {
    events,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};

export const createEvent = async (
  input: EventInput,
  accessToken: string,
): Promise<Event> => {
  const { availableSeats, ...eventFields } = input;
  const { data, error } = await createEventsClient(accessToken)
    .from('events')
    .insert({ ...eventFields, available_seats: availableSeats })
    .select(EVENT_COLUMNS)
    .single();

  if (error) {
    handleEventWriteError(error);
  }

  return eventSchema.parse(data);
};

export const updateEvent = async (
  id: string,
  input: Partial<EventInput>,
  accessToken: string,
): Promise<Event> => {
  const { availableSeats, ...eventFields } = input;
  const updateFields = {
    ...eventFields,
    ...(availableSeats === undefined ? {} : { available_seats: availableSeats }),
  };
  const { data, error } = await createEventsClient(accessToken)
    .from('events')
    .update(updateFields)
    .eq('id', id)
    .select(EVENT_COLUMNS)
    .maybeSingle();

  if (error) {
    handleEventWriteError(error);
  }
  if (!data) {
    throw new HttpError(404, 'Event not found');
  }

  return eventSchema.parse(data);
};

export const deleteEvent = async (
  id: string,
  accessToken: string,
): Promise<void> => {
  const { data, error } = await createEventsClient(accessToken)
    .from('events')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    if (error.code === '23503') throw new HttpError(409, 'This event has booking records or ticket holds and cannot be deleted');
    throw error;
  }
  if (!data) {
    throw new HttpError(404, 'Event not found');
  }
};

export const addEventSeats = async (
  id: string,
  seats: number,
  accessToken: string,
): Promise<Event> => {
  const { data, error } = await createEventsClient(accessToken)
    .rpc('add_event_seats', {
      p_event_id: id,
      p_seats: seats,
    });

  if (error) {
    if (error.message?.includes('event') || error.message?.includes('seats')) {
      throw new HttpError(400, error.message);
    }
    throw error;
  }
  if (!data) {
    throw new HttpError(404, 'Event not found');
  }

  return eventSchema.parse(data);
};
