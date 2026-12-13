import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { RouteLink } from '../routes/RouteLink'
import { usePathname } from '../routes/navigation'
import { canManageEvents } from '../utils/permissions'
import { ResponsiveNavigation } from './ResponsiveNavigation'
import { Button } from './ui'

export function SiteHeader({ contentId }: { contentId: string }) {
  const { user, status, logout } = useAuth()
  const isAdmin = canManageEvents(user?.role ?? null)
  const isHome = usePathname() === routes.home

  return (
    <header className="border-b border-border bg-surface">
      <div className="page-shell site-header flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
        <RouteLink to={routes.home} className="brand text-text"><span className="brand-mark" aria-hidden="true"><span /></span>Event Ticket Booking System</RouteLink>
        <ResponsiveNavigation contentId={contentId}>
          <RouteLink to={routes.events} className="site-nav-link" data-current={isHome || undefined}>Events</RouteLink>
          {user && (
            <>
              {isAdmin ? <RouteLink to={routes.adminEvents} className="site-nav-link">Manage Events</RouteLink> : <RouteLink to={routes.bookings} className="site-nav-link">My Bookings</RouteLink>}
              <Button variant="outline" onClick={logout}>Log out</Button>
            </>
          )}
          {status === 'unauthenticated' && (
            <>
              <RouteLink to={routes.login} className="site-nav-link">Log in</RouteLink>
              <Button asChild><RouteLink to={routes.register}>Register</RouteLink></Button>
            </>
          )}
        </ResponsiveNavigation>
      </div>
    </header>
  )
}
