export type Role = 'USER' | 'ADMIN'
export type BookingStatus = 'confirmed' | 'cancelled'

export interface User {
  id: string
  email: string
  role: Role
}

export interface LoginInput {
  email: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  user: User
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export const eventCategories = ['concert', 'conference', 'sports', 'theatre'] as const
export type EventCategory = (typeof eventCategories)[number]

export interface Event {
  id: string
  eventCode: string
  name: string
  venue: string
  category: EventCategory
  date: string
  price: number
  availableSeats: number
}

export type CreateEventInput = Omit<Event, 'id' | 'eventCode'>
export type UpdateEventInput = Partial<CreateEventInput>

export interface EventQuery {
  name?: string
  venue?: string
  category?: EventCategory
  date?: string
  startDate?: string
  endDate?: string
  minPrice?: number
  maxPrice?: number
  page?: number
  limit?: number
  sortBy?: 'date' | 'name' | 'price'
  sortOrder?: 'asc' | 'desc'
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface EventList {
  events: Event[]
  pagination?: Pagination
}

export interface Booking {
  id: string
  user_id: string
  event_id: string
  quantity: number
  total_price: number
  booking_date: string
  status: BookingStatus
  userName?: string
  event?: Pick<Event, 'name' | 'date'> & Partial<Pick<Event, 'eventCode' | 'venue' | 'category'>>
  currentEventDateTime?: string
}

export interface CreateBookingInput {
  eventId: string
  quantity: number
}

export interface BookingHold {
  id: string
  user_id: string
  event_id: string
  quantity: number
  expires_at: string
  status: 'held'
}

export const apiErrorKinds = ['unauthorized', 'forbidden', 'server', 'http', 'network', 'timeout', 'aborted', 'invalid-response', 'unknown'] as const
export type ApiErrorKind = (typeof apiErrorKinds)[number]

export interface ApiError {
  message: string
  status: number | null
  kind: ApiErrorKind
  retryable: boolean
}
