import { apiPaths } from '../config/app'
import type { Booking, BookingHold, CreateBookingInput } from '../types/api'
import { api, authenticatedRequest } from './client'
import { bookingHistory, invalidateEventQueries } from './queryCache'
import { expectField, isBooking, isBookingList, isHold } from './response'
import { activeToken } from './session'

export function listBookings(): Promise<Booking[]> {
  return bookingHistory.read(activeToken() ?? '', async () => {
    const { data } = await api.get<unknown>(apiPaths.myBookings, authenticatedRequest)
    return expectField(data, 'bookings', isBookingList, 'bookings')
  })
}

async function writeBooking(path: string, body?: CreateBookingInput | { tickets: number }, idempotencyKey?: string): Promise<Booking> {
  const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
  const { data } = await api.post<unknown>(path, body, { ...authenticatedRequest, headers })
  bookingHistory.invalidate()
  invalidateEventQueries()
  return expectField(data, 'booking', isBooking, 'bookings')
}

export function createBooking(input: CreateBookingInput, idempotencyKey?: string): Promise<Booking> {
  return writeBooking(apiPaths.bookings, input, idempotencyKey)
}

export function bookEventTickets(eventId: string, tickets: number, idempotencyKey?: string): Promise<Booking> {
  return writeBooking(apiPaths.bookEvent(eventId), { tickets }, idempotencyKey)
}

export function cancelBooking(id: string): Promise<Booking> {
  return writeBooking(apiPaths.cancelBooking(id))
}

export async function createHold(input: CreateBookingInput): Promise<BookingHold> {
  const { data } = await api.post<unknown>(apiPaths.holds, input, authenticatedRequest)
  return expectField(data, 'hold', isHold, 'bookings')
}

export function confirmHold(id: string): Promise<Booking> {
  return writeBooking(apiPaths.confirmHold(id))
}

export async function cancelHold(id: string): Promise<void> {
  await api.delete(apiPaths.hold(id), authenticatedRequest)
}
