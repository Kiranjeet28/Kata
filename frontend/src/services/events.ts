import { apiPaths, eventCacheTtlMs } from '../config/app'
import type { CreateEventInput, Event, EventList, EventQuery, UpdateEventInput } from '../types/api'
import { createResponseCache } from './cache'
import { api } from './client'
import { activeToken } from './session'

const eventsCache = createResponseCache<EventList>(eventCacheTtlMs)

function readEvents(path: string, query: EventQuery, token: string | null): Promise<EventList> {
  const filters = Object.entries(query).filter(([, value]) => value !== undefined).sort(([a], [b]) => a.localeCompare(b))
  const key = JSON.stringify([path, token, filters])

  return eventsCache.read(key, async () => {
    const { data } = await api.get<EventList>(path, { params: query })
    if (!Array.isArray(data?.events)) {
      throw new Error('The events API returned an unexpected response.')
    }
    return data
  })
}

export function listEvents(query: EventQuery = {}, refresh = false): Promise<EventList> {
  if (refresh) eventsCache.invalidate()
  return readEvents(apiPaths.events, query, null)
}

export function searchEvents(query: EventQuery, refresh = false): Promise<EventList> {
  if (refresh) eventsCache.invalidate()
  return readEvents(apiPaths.searchEvents, query, activeToken())
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const { data } = await api.post<{ event: Event }>(apiPaths.events, input)
  eventsCache.invalidate()
  return data.event
}

export async function updateEvent(id: string, change: UpdateEventInput): Promise<Event> {
  const { data } = await api.put<{ event: Event }>(apiPaths.event(id), change)
  eventsCache.invalidate()
  return data.event
}
