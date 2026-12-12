import { useId, useState } from 'react'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { RouteLink } from '../routes/RouteLink'
import { canManageEvents } from '../utils/permissions'
import { Button } from './ui'

export function SiteHeader() {
  const { user, status, logout } = useAuth()
  const [expanded, setExpanded] = useState(false)
  const navigationId = useId()

  return (
    <header className="border-b border-border bg-surface">
      <div className="page-shell flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-3">
        <RouteLink to={routes.home} className="text-h3 font-bold text-text">Kata Tickets</RouteLink>
        <Button
          variant="outline"
          className="md:hidden"
          aria-controls={navigationId}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          Menu
        </Button>
        <nav
          id={navigationId}
          aria-label="Main navigation"
          className={(expanded ? 'flex' : 'hidden') + ' w-full flex-col items-start gap-3 text-label md:flex md:w-auto md:flex-row md:items-center md:gap-5'}
          onClick={() => setExpanded(false)}
        >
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
        </nav>
      </div>
    </header>
  )
}
