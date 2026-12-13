import { eventCategories } from '../types/api'
import type { ApiError, Booking, BookingHold, Event, EventList, LoginResponse, Pagination, User } from '../types/api'

type Check<T> = (value: unknown) => value is T

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isDateTime(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function isBookedEvent(value: unknown): value is NonNullable<Booking['event']> {
  return isRecord(value) && typeof value.name === 'string' && isDateTime(value.date) &&
    (value.eventCode === undefined || typeof value.eventCode === 'string') &&
    (value.venue === undefined || typeof value.venue === 'string') &&
    (value.category === undefined || eventCategories.some((category) => category === value.category))
}

export function isUser(value: unknown): value is User {
  return isRecord(value) && typeof value.id === 'string' && typeof value.email === 'string' &&
    (value.role === 'USER' || value.role === 'ADMIN')
}

export function isLogin(value: unknown): value is LoginResponse {
  return isRecord(value) && typeof value.accessToken === 'string' && isUser(value.user)
}

export function isEvent(value: unknown): value is Event {
  return isRecord(value) && typeof value.id === 'string' && typeof value.eventCode === 'string' &&
    typeof value.name === 'string' && typeof value.venue === 'string' && isDateTime(value.date) &&
    eventCategories.some((category) => category === value.category) && isNumber(value.price) &&
    isNumber(value.availableSeats) && Number.isInteger(value.availableSeats) && value.availableSeats >= 0
}

function isPagination(value: unknown): value is Pagination {
  return isRecord(value) && [value.page, value.limit, value.total, value.totalPages].every(Number.isSafeInteger)
}

export function isEventList(value: unknown): value is EventList {
  return isRecord(value) && Array.isArray(value.events) && value.events.every(isEvent) &&
    (value.pagination === undefined || isPagination(value.pagination))
}

export function isBooking(value: unknown): value is Booking {
  return isRecord(value) && typeof value.id === 'string' && typeof value.user_id === 'string' &&
    typeof value.event_id === 'string' && isDateTime(value.booking_date) &&
    Number.isSafeInteger(value.quantity) && isNumber(value.total_price) &&
    (value.event === undefined || isBookedEvent(value.event)) &&
    (value.currentEventDateTime === undefined || isDateTime(value.currentEventDateTime)) &&
    (value.status === 'confirmed' || value.status === 'cancelled')
}

export function isBookingList(value: unknown): value is Booking[] {
  return Array.isArray(value) && value.every(isBooking)
}

export function isHold(value: unknown): value is BookingHold {
  return isRecord(value) && typeof value.id === 'string' && typeof value.user_id === 'string' &&
    typeof value.event_id === 'string' && typeof value.expires_at === 'string' &&
    Number.isSafeInteger(value.quantity) && value.status === 'held'
}

export function expectResponse<T>(value: unknown, check: Check<T>, service: string): T {
  if (check(value)) return value
  throw {
    kind: 'invalid-response',
    status: null,
    message: 'The ' + service + ' API returned an unexpected response.',
    retryable: false,
  } satisfies ApiError
}

export function expectField<T>(body: unknown, key: string, check: Check<T>, service: string): T {
  return expectResponse(isRecord(body) ? body[key] : undefined, check, service)
}
