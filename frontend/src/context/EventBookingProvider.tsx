import { useCallback } from 'react'
import type { ReactNode } from 'react'
import * as bookingsApi from '../services/bookings'
import * as eventsApi from '../services/events'
import type { Booking, CreateBookingInput, EventList, EventQuery, UpdateEventInput } from '../types/api'
import { EventBookingContext } from './eventBookingState'
import { useResource } from './useResource'

export function EventBookingProvider({ children }: { children: ReactNode }) {
  const { state: catalog, load: loadCatalog, update: updateCatalog } = useResource<EventList>({ events: [] })
  const { state: search, load: loadSearch, update: updateSearch } = useResource<EventList>({ events: [] })
  const { state: bookings, load: loadBookingList, update: updateBookings } = useResource<Booking[]>([])

  const loadEvents = useCallback(() => loadCatalog(eventsApi.listEvents), [loadCatalog])
  const searchEvents = useCallback((query: EventQuery) => loadSearch(() => eventsApi.searchEvents(query)), [loadSearch])
  const loadBookings = useCallback(() => loadBookingList(bookingsApi.listBookings), [loadBookingList])

  async function updateEvent(id: string, change: UpdateEventInput) {
    const event = await eventsApi.updateEvent(id, change)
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
      catalog, search, bookings, loadEvents, searchEvents, updateEvent, loadBookings, createBooking, cancelBooking,
    }}>
      {children}
    </EventBookingContext.Provider>
  )
}
