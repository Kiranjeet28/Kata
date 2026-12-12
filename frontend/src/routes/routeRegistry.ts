import type { ComponentType } from 'react'
import { routes } from '../config/app'

type Route = {
  path: string
  access: 'public' | 'authenticated' | 'admin'
  load(): Promise<{ default: ComponentType }>
}

export const routeRegistry: Route[] = [
  { path: routes.home, access: 'public', load: () => import('../pages/HomePage') },
  { path: routes.events, access: 'public', load: () => import('../pages/EventsPage') },
  { path: routes.login, access: 'public', load: () => import('../pages/LoginPage') },
  { path: routes.register, access: 'public', load: () => import('../pages/RegisterPage') },
  { path: routes.search, access: 'authenticated', load: () => import('../pages/EventSearchPage') },
  { path: routes.bookings, access: 'authenticated', load: () => import('../pages/BookingsPage') },
  { path: routes.admin, access: 'admin', load: () => import('../pages/AdminPage') },
  { path: routes.adminEvents, access: 'admin', load: () => import('../pages/AdminEventsPage') },
  { path: routes.adminCreateEvent, access: 'admin', load: () => import('../pages/CreateEventPage') },
  { path: routes.adminBookings, access: 'admin', load: () => import('../pages/AdminBookingsPage') },
]
