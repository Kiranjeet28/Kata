import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { env } from '../config/env';
import { HttpError } from '../utils/http-error';
import type { Event, EventFilters, EventInput } from '../types/event';

const eventSchema = z.object({
  id: z.string(),
  name: z.string(),
  venue: z.string(),
  category: z.string(),
  date: z.string(),
  price: z.number(),
});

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
): Promise<Event[]> => {
  let query = createEventsClient()
    .from('events')
    .select('*')
    .gt('date', new Date().toISOString());

  if (filters.name) {
    query = query.ilike('name', `%${filters.name}%`);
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
  if (filters.maxPrice !== undefined) {
    query = query.lte('price', filters.maxPrice);
  }

  const { data, error } = await query.order('date', { ascending: true });
  if (error) {
    throw error;
  }

  return z.array(eventSchema).parse(data);
};

export const createEvent = async (
  input: EventInput,
  accessToken: string,
): Promise<Event> => {
  const { data, error } = await createEventsClient(accessToken)
    .from('events')
    .insert(input)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return eventSchema.parse(data);
};

export const updateEvent = async (
  id: string,
  input: Partial<EventInput>,
  accessToken: string,
): Promise<Event> => {
  const { data, error } = await createEventsClient(accessToken)
    .from('events')
    .update(input)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    throw error;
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
    throw error;
  }
  if (!data) {
    throw new HttpError(404, 'Event not found');
  }
};
