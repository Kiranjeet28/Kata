import { useCallback, useRef } from 'react'
import type { ReactNode } from 'react'
import * as bookingsApi from '../services/bookings'
import * as adminApi from '../services/admin'
import * as eventsApi from '../services/events'
import type { Booking, CreateBookingInput, CreateEventInput, Event, EventList, EventQuery, UpdateEventInput } from '../types/api'
import { EventBookingContext } from './eventBookingState'
import { useResource } from './useResource'

export function EventBookingProvider({ children }: { children: ReactNode }) {
  const { state: catalog, load: loadCatalog, update: updateCatalog } = useResource<EventList>({ events: [] })
  const { state: search, load: loadSearch, update: updateSearch } = useResource<EventList>({ events: [] })
  const { state: bookings, load: loadBookingList, update: updateBookings } = useResource<Booking[]>([])
  const lastSearch = useRef<EventQuery | null>(null)

  const loadEvents = useCallback((refresh = false) => loadCatalog(() => eventsApi.listEvents({}, refresh)), [loadCatalog])
  const searchEvents = useCallback(
    (query: EventQuery, refresh = false) => {
      lastSearch.current = query
      return loadSearch(() => eventsApi.searchEvents(query, refresh))
    },
    [loadSearch],
  )
  const loadBookings = useCallback(() => loadBookingList(bookingsApi.listBookings), [loadBookingList])

  async function createEvent(input: CreateEventInput) {
    const event = await adminApi.createEvent(input)
    updateCatalog((list) => ({ ...list, events: [...list.events.filter((item) => item.id !== event.id), event] }))
    return event
  }

  function replaceEvent(event: Event) {
    const apply = (list: EventList) => ({
      ...list,
      events: list.events.map((item) => item.id === event.id ? event : item),
    })
    updateCatalog(apply)
    updateSearch(apply)
    return event
  }

  async function updateEvent(id: string, change: UpdateEventInput) {
    return replaceEvent(await adminApi.updateEvent(id, change))
  }

  async function addEventSeats(id: string, seats: number) {
    return replaceEvent(await adminApi.addEventSeats(id, seats))
  }

  async function deleteEvent(id: string) {
    await adminApi.deleteEvent(id)
    const remove = (list: EventList) => ({ ...list, events: list.events.filter((item) => item.id !== id) })
    updateCatalog(remove)
    updateSearch(remove)
  }

  async function createBooking(input: CreateBookingInput, idempotencyKey?: string) {
    const booking = await bookingsApi.createBooking(input, idempotencyKey)
    updateBookings((list) => [booking, ...list.filter((item) => item.id !== booking.id)])
    void loadEvents()
    if (lastSearch.current) void searchEvents(lastSearch.current)
    return booking
  }

  async function cancelBooking(id: string) {
    const booking = await bookingsApi.cancelBooking(id)
    updateBookings((list) => list.map((item) => item.id === id ? booking : item))
    void loadEvents()
    if (lastSearch.current) void searchEvents(lastSearch.current)
    return booking
  }

  return (
    <EventBookingContext.Provider value={{
      catalog, search, bookings, loadEvents, searchEvents, createEvent, updateEvent, deleteEvent, addEventSeats,
      loadBookings, createBooking, cancelBooking,
    }}>
      {children}
    </EventBookingContext.Provider>
  )
}
