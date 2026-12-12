import { bookingCacheTtlMs, eventCacheTtlMs } from '../config/app'
import type { Booking, EventList, User } from '../types/api'
import { createResponseCache } from './cache'

export const publicEvents = createResponseCache<EventList>(eventCacheTtlMs)
export const eventSearch = createResponseCache<EventList>(eventCacheTtlMs)
export const bookingHistory = createResponseCache<Booking[]>(bookingCacheTtlMs)
export const currentUserRequests = createResponseCache<User>(0)

export function invalidateEventQueries() {
  publicEvents.invalidate()
  eventSearch.invalidate()
}

export function clearSessionQueries() {
  eventSearch.invalidate()
  bookingHistory.invalidate()
  currentUserRequests.invalidate()
}
