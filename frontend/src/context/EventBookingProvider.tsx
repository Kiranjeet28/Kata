import { useCallback, useMemo } from 'react'
import type { ReactNode } from 'react'
import * as bookingsApi from '../services/bookings'
import * as adminApi from '../services/admin'
import * as eventsApi from '../services/events'
import type { Booking, CreateBookingInput, CreateEventInput, Event, EventList, EventQuery, UpdateEventInput } from '../types/api'
import { EventBookingActionsContext, EventBookingContext } from './eventBookingState'
import { useResource } from './useResource'

export function EventBookingProvider({ children }: { children: ReactNode }) {
  const { state: catalog, load: loadCatalog, update: updateCatalog } = useResource<EventList>({ events: [] })
  const { state: search, load: loadSearch } = useResource<EventList>({ events: [] })
  const { state: bookings, load: loadBookingList, update: updateBookings } = useResource<Booking[]>([])

  const loadEvents = useCallback((refresh = false) => loadCatalog(() => eventsApi.listEvents({}, refresh)), [loadCatalog])
  const searchEvents = useCallback(
    (query: EventQuery, refresh = false) => loadSearch(() => eventsApi.searchEvents(query, refresh)),
    [loadSearch],
  )
  const loadBookings = useCallback(() => loadBookingList(bookingsApi.listBookings), [loadBookingList])

  const actions = useMemo(() => {
    function replaceCatalogEvent(event: Event) {
      updateCatalog((list) => ({ ...list, events: list.events.map((item) => item.id === event.id ? event : item) }))
      return event
    }

    return {
      async createEvent(input: CreateEventInput) {
        const event = await adminApi.createEvent(input)
        updateCatalog((list) => ({ ...list, events: [...list.events.filter((item) => item.id !== event.id), event] }))
        return event
      },
      async updateEvent(id: string, change: UpdateEventInput) {
        return replaceCatalogEvent(await adminApi.updateEvent(id, change))
      },
      async addEventSeats(id: string, seats: number) {
        return replaceCatalogEvent(await adminApi.addEventSeats(id, seats))
      },
      async deleteEvent(id: string) {
        await adminApi.deleteEvent(id)
        updateCatalog((list) => ({ ...list, events: list.events.filter((item) => item.id !== id) }))
      },
      async createBooking(input: CreateBookingInput, idempotencyKey?: string) {
        const booking = await bookingsApi.createBooking(input, idempotencyKey)
        void loadBookings()
        return booking
      },
      async cancelBooking(id: string) {
        const booking = await bookingsApi.cancelBooking(id)
        updateBookings((list) => list.map((item) => item.id === id ? { ...item, ...booking } : item))
        return booking
      },
    }
  }, [loadBookings, updateBookings, updateCatalog])

  const resources = useMemo(() => ({ catalog, search, bookings, loadEvents, searchEvents, loadBookings }),
    [catalog, search, bookings, loadEvents, searchEvents, loadBookings])

  return (
    <EventBookingContext.Provider value={resources}>
      <EventBookingActionsContext.Provider value={actions}>{children}</EventBookingActionsContext.Provider>
    </EventBookingContext.Provider>
  )
}
