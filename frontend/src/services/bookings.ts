import { apiPaths, bookingCacheTtlMs } from '../config/app'
import type { Booking, CreateBookingInput } from '../types/api'
import { createResponseCache } from './cache'
import { api } from './client'
import { activeToken } from './session'

const bookingsCache = createResponseCache<Booking[]>(bookingCacheTtlMs)

export function listBookings(): Promise<Booking[]> {
  return bookingsCache.read(activeToken() ?? '', async () => {
    const { data } = await api.get<{ bookings: Booking[] }>(apiPaths.myBookings)
    return data.bookings
  })
}

export async function createBooking(input: CreateBookingInput, idempotencyKey?: string): Promise<Booking> {
  const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
  const { data } = await api.post<{ booking: Booking }>(apiPaths.bookings, input, { headers })
  bookingsCache.invalidate()
  return data.booking
}

export async function cancelBooking(id: string): Promise<Booking> {
  const { data } = await api.post<{ booking: Booking }>(apiPaths.cancelBooking(id))
  bookingsCache.invalidate()
  return data.booking
}
