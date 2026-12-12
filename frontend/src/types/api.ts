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

export interface Event {
  id: string
  name: string
  venue: string
  category: string
  date: string
  price: number
}

export type CreateEventInput = Omit<Event, 'id'>
export type UpdateEventInput = Partial<CreateEventInput>

export interface EventQuery {
  name?: string
  venue?: string
  category?: string
  date?: string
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
}

export interface CreateBookingInput {
  eventId: string
  quantity: number
}

export interface ApiError {
  message: string
  status: number | null
}
