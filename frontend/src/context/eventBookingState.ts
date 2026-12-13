import { createContext, useContext } from 'react'
import type { ApiError, Booking, CreateBookingInput, CreateEventInput, Event, EventList, EventQuery, UpdateEventInput } from '../types/api'

export type Resource<T> = {
  data: T
  status: 'idle' | 'loading' | 'ready' | 'error'
  error: ApiError | null
}

type EventBookingState = {
  catalog: Resource<EventList>
  search: Resource<EventList>
  bookings: Resource<Booking[]>
  loadEvents(refresh?: boolean): Promise<void>
  searchEvents(query: EventQuery, refresh?: boolean): Promise<void>
  loadBookings(): Promise<void>
}

type EventBookingActions = {
  createEvent(input: CreateEventInput): Promise<Event>
  updateEvent(id: string, change: UpdateEventInput): Promise<Event>
  deleteEvent(id: string): Promise<void>
  addEventSeats(id: string, seats: number): Promise<Event>
  createBooking(input: CreateBookingInput, idempotencyKey?: string): Promise<Booking>
  cancelBooking(id: string): Promise<Booking>
}

export const EventBookingContext = createContext<EventBookingState | null>(null)
export const EventBookingActionsContext = createContext<EventBookingActions | null>(null)

export function useEventBookings() {
  const context = useContext(EventBookingContext)
  if (!context) throw new Error('useEventBookings requires an EventBookingProvider')
  return context
}

export function useEventBookingActions() {
  const actions = useContext(EventBookingActionsContext)
  if (!actions) throw new Error('useEventBookingActions requires an EventBookingProvider')
  return actions
}
