import { eventCategories } from '../types/api'
import type { Role } from '../types/api'

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const normalizedApiBaseUrl = configuredApiBaseUrl?.replace(/\/+$/, '')
export const apiBaseUrl = normalizedApiBaseUrl
  ? (/\/api$/i.test(normalizedApiBaseUrl) ? normalizedApiBaseUrl : `${normalizedApiBaseUrl}/api`)
  : '/api'
export const eventCacheTtlMs = 60_000
export const bookingCacheTtlMs = 30_000
export const apiTimeoutMs = 15_000
export const eventCategoryOptions = eventCategories.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))

export const routes = {
  home: '/',
  events: '/events',
  login: '/login',
  register: '/register',
  search: '/events/search',
  bookings: '/bookings',
  admin: '/admin',
  adminEvents: '/admin/events',
  adminCreateEvent: '/admin/events/new',
  adminBookings: '/admin/bookings',
}

export const storageKeys = { accessToken: 'accessToken' }
export const httpStatus = { unauthorized: 401, forbidden: 403 }
export const permissions = { manageEvents: ['ADMIN'] as readonly Role[] }

export const apiPaths = {
  login: '/auth/login',
  register: '/auth/register',
  currentUser: '/auth/user',
  adminUser: '/auth/admin',
  events: '/events',
  searchEvents: '/events/search',
  event: (id: string) => '/events/' + encodeURIComponent(id),
  addEventSeats: (id: string) => '/events/' + encodeURIComponent(id) + '/add-seats',
  bookEvent: (id: string) => '/events/' + encodeURIComponent(id) + '/book',
  bookings: '/bookings',
  myBookings: '/bookings/me',
  cancelBooking: (id: string) => '/bookings/' + encodeURIComponent(id) + '/cancel',
  holds: '/bookings/holds',
  hold: (id: string) => '/bookings/holds/' + encodeURIComponent(id),
  confirmHold: (id: string) => '/bookings/holds/' + encodeURIComponent(id) + '/confirm',
}
