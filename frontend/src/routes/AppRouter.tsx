import { lazy, Suspense, useEffect } from 'react'
import type { ReactNode } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { canManageEvents } from '../utils/permissions'
import { navigate, usePathname } from './navigation'
import { RouteLink } from './RouteLink'

const EventsPage = lazy(() => import('../pages/EventsPage'))
const AuthPage = lazy(() => import('../pages/AuthPage'))
const BookingsPage = lazy(() => import('../pages/BookingsPage'))
const AdminPage = lazy(() => import('../pages/AdminPage'))

type Route = { access: 'public' | 'authenticated' | 'admin'; render(): ReactNode }

const routeTable: Record<string, Route> = {
  [routes.home]: { access: 'public', render: () => <EventsPage /> },
  [routes.events]: { access: 'public', render: () => <EventsPage /> },
  [routes.login]: { access: 'public', render: () => <AuthPage /> },
  [routes.register]: { access: 'public', render: () => <AuthPage registration /> },
  [routes.search]: { access: 'authenticated', render: () => <EventsPage searchMode /> },
  [routes.bookings]: { access: 'authenticated', render: () => <BookingsPage /> },
  [routes.admin]: { access: 'admin', render: () => <AdminPage /> },
}

function LoginRedirect() {
  useEffect(() => { navigate(routes.login, true) }, [])
  return <StatusMessage>Opening the login page…</StatusMessage>
}

export function AppRouter() {
  const pathname = usePathname()
  const { status, user } = useAuth()
  const path = pathname.replace(/\/+$/, '') || routes.home
  const route = routeTable[path]

  if (!route) {
    return <section className="space-y-3"><h1 className="page-title">Page not found</h1><RouteLink to={routes.events}>Browse events</RouteLink></section>
  }

  if (route.access !== 'public') {
    if (status === 'loading') return <StatusMessage>Checking your session…</StatusMessage>
    if (status === 'unauthenticated') return <LoginRedirect />
    if (route.access === 'admin' && !canManageEvents(user?.role ?? null)) {
      return (
        <section className="space-y-3">
          <h1 className="page-title">Access denied</h1>
          <StatusMessage error>This page requires administrator access.</StatusMessage>
          <RouteLink to={routes.events}>Browse events</RouteLink>
        </section>
      )
    }
  }

  return <Suspense key={path} fallback={<StatusMessage>Loading page…</StatusMessage>}>{route.render()}</Suspense>
}
