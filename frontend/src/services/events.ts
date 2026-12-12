import { apiPaths } from '../config/app'
import type { EventList, EventQuery } from '../types/api'
import { api, authenticatedRequest } from './client'
import { eventSearch, publicEvents } from './queryCache'
import { expectResponse, isEventList } from './response'
import { activeToken } from './session'

export { createEvent, updateEvent } from './admin'

function readEvents(query: EventQuery, protectedSearch: boolean, refresh: boolean): Promise<EventList> {
  const cache = protectedSearch ? eventSearch : publicEvents
  const path = protectedSearch ? apiPaths.searchEvents : apiPaths.events
  const filters = Object.entries(query).filter(([, value]) => value !== undefined).sort(([a], [b]) => a.localeCompare(b))
  const key = JSON.stringify([protectedSearch ? activeToken() : null, filters])
  const config = protectedSearch ? authenticatedRequest : undefined
  if (refresh) cache.invalidate()

  return cache.read(key, async () => {
    const { data } = await api.get<unknown>(path, { ...config, params: Object.fromEntries(filters) })
    return expectResponse(data, isEventList, 'events')
  })
}

export function listEvents(query: EventQuery = {}, refresh = false): Promise<EventList> {
  return readEvents(query, false, refresh)
}

export function searchEvents(query: EventQuery, refresh = false): Promise<EventList> {
  return readEvents(query, true, refresh)
}
