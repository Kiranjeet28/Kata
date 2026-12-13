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
    <header className="site-header-frame sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="page-shell site-header flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
        <RouteLink to={routes.home} className="brand text-text"><span className="brand-mark" aria-hidden="true"><i className="fa-solid fa-ticket" /></span><span className="brand-copy"><span>Event Ticket Booking System</span><small aria-hidden="true">Events &amp; reservations</small></span></RouteLink>
        <ResponsiveNavigation contentId={contentId}>
          <RouteLink to={routes.events} className="site-nav-link" data-current={isHome || undefined}><i className="fa-solid fa-calendar-days nav-icon" aria-hidden="true" />Events</RouteLink>
          {user && (
            <>
              {isAdmin ? <RouteLink to={routes.adminEvents} className="site-nav-link"><i className="fa-solid fa-sliders nav-icon" aria-hidden="true" />Manage Events</RouteLink> : <RouteLink to={routes.bookings} className="site-nav-link"><i className="fa-solid fa-clipboard-list nav-icon" aria-hidden="true" />My Bookings</RouteLink>}
              <Button variant="outline" onClick={logout}><i className="fa-solid fa-right-from-bracket button-icon" aria-hidden="true" />Log out</Button>
            </>
          )}
          {status === 'unauthenticated' && (
            <>
              <RouteLink to={routes.login} className="site-nav-link"><i className="fa-solid fa-right-to-bracket nav-icon" aria-hidden="true" />Log in</RouteLink>
              <Button asChild className="nav-register"><RouteLink to={routes.register}><i className="fa-solid fa-user-plus button-icon" aria-hidden="true" />Register</RouteLink></Button>
            </>
          )}
        </ResponsiveNavigation>
      </div>
    </header>
  )
}
