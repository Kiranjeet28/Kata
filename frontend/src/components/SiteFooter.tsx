import { routes } from '../config/app'
import { RouteLink } from '../routes/RouteLink'

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="page-shell flex flex-col gap-3 py-4 text-caption text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>Event Ticket Booking System</span>
        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            <li><RouteLink to={routes.home}>Home</RouteLink></li>
            <li><RouteLink to={routes.events}>Browse events</RouteLink></li>
          </ul>
        </nav>
      </div>
    </footer>
  )
}
