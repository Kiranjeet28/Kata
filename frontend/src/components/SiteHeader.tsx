import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { RouteLink } from '../routes/RouteLink'
import { canManageEvents } from '../utils/permissions'
import { ResponsiveNavigation } from './ResponsiveNavigation'
import { Button } from './ui'

export function SiteHeader({ contentId }: { contentId: string }) {
  const { user, status, logout } = useAuth()

  return (
    <header className="border-b border-border bg-surface">
      <div className="page-shell flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-3">
        <RouteLink to={routes.home} className="text-h3 font-bold text-text">Kata Tickets</RouteLink>
        <ResponsiveNavigation contentId={contentId}>
          <RouteLink to={routes.events}>Events</RouteLink>
          {user && (
            <>
              <RouteLink to={routes.search}>Search</RouteLink>
              <RouteLink to={routes.bookings}>My bookings</RouteLink>
              {canManageEvents(user.role) && <RouteLink to={routes.admin}>Admin</RouteLink>}
              <Button variant="outline" onClick={logout}>Log out</Button>
            </>
          )}
          {status === 'unauthenticated' && (
            <>
              <RouteLink to={routes.login}>Log in</RouteLink>
              <RouteLink to={routes.register}>Register</RouteLink>
            </>
          )}
        </ResponsiveNavigation>
      </div>
    </header>
  )
}
