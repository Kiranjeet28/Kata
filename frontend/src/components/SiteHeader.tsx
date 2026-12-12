import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { RouteLink } from '../routes/RouteLink'
import { canManageEvents } from '../utils/permissions'

export function SiteHeader() {
  const { user, status, logout } = useAuth()

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
        <RouteLink to={routes.home} className="text-xl font-bold text-slate-950 no-underline">Kata Tickets</RouteLink>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <RouteLink to={routes.events}>Events</RouteLink>
          {user && (
            <>
              <RouteLink to={routes.search}>Search</RouteLink>
              <RouteLink to={routes.bookings}>My bookings</RouteLink>
              {canManageEvents(user.role) && <RouteLink to={routes.admin}>Admin</RouteLink>}
              <button type="button" className="button-outline" onClick={logout}>Log out</button>
            </>
          )}
          {status === 'unauthenticated' && (
            <>
              <RouteLink to={routes.login}>Log in</RouteLink>
              <RouteLink to={routes.register}>Register</RouteLink>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
