import { useCallback } from 'react'
import type { ReactNode } from 'react'
import * as bookingsApi from '../services/bookings'
import * as adminApi from '../services/admin'
import * as eventsApi from '../services/events'
import type { Booking, CreateBookingInput, CreateEventInput, EventList, EventQuery, UpdateEventInput } from '../types/api'
import { EventBookingContext } from './eventBookingState'
import { useResource } from './useResource'

export function EventBookingProvider({ children }: { children: ReactNode }) {
  const { state: catalog, load: loadCatalog, update: updateCatalog } = useResource<EventList>({ events: [] })
  const { state: search, load: loadSearch, update: updateSearch } = useResource<EventList>({ events: [] })
  const { state: bookings, load: loadBookingList, update: updateBookings } = useResource<Booking[]>([])

  const loadEvents = useCallback((refresh = false) => loadCatalog(() => eventsApi.listEvents({}, refresh)), [loadCatalog])
  const searchEvents = useCallback(
    (query: EventQuery, refresh = false) => loadSearch(() => eventsApi.searchEvents(query, refresh)),
    [loadSearch],
  )
  const loadBookings = useCallback(() => loadBookingList(bookingsApi.listBookings), [loadBookingList])

  async function createEvent(input: CreateEventInput) {
    const event = await adminApi.createEvent(input)
    updateCatalog((list) => ({ ...list, events: [...list.events.filter((item) => item.id !== event.id), event] }))
    return event
  }

  async function updateEvent(id: string, change: UpdateEventInput) {
    const event = await adminApi.updateEvent(id, change)
    const apply = (list: EventList) => ({
      ...list,
      events: list.events.map((item) => item.id === id ? event : item),
    })
    updateCatalog(apply)
    updateSearch(apply)
    return event
  }

  async function createBooking(input: CreateBookingInput, idempotencyKey?: string) {
    const booking = await bookingsApi.createBooking(input, idempotencyKey)
    updateBookings((list) => [booking, ...list.filter((item) => item.id !== booking.id)])
    return booking
  }

  async function cancelBooking(id: string) {
    const booking = await bookingsApi.cancelBooking(id)
    updateBookings((list) => list.map((item) => item.id === id ? booking : item))
    return booking
  }

  return (
    <EventBookingContext.Provider value={{
      catalog, search, bookings, loadEvents, searchEvents, createEvent, updateEvent, loadBookings, createBooking, cancelBooking,
    }}>
      {children}
    </EventBookingContext.Provider>
  )
}
