import { useId } from 'react'
import { routes } from '../config/app'
import { RouteLink } from '../routes/RouteLink'
import { Button } from './ui'

export function CatalogBanner({ admin, authenticated, expanded, controls, filterCount, onToggle }: {
  admin: boolean; authenticated: boolean; expanded: boolean; controls: string; filterCount: number; onToggle(): void
}) {
  const title = useId()
  const roleMessage = admin
    ? 'Signed in as Admin — Create, update, delete events, and add seats.'
    : authenticated
      ? 'Signed in as User — Browse upcoming events, book tickets, and manage reservations.'
      : 'Browse upcoming events — Sign in to book tickets or manage events.'

  return (
    <section className="catalog-banner" aria-labelledby={title}>
      <div className="page-shell catalog-banner-inner">
        <div className="catalog-intro">
          <p className="catalog-kicker"><i className="fa-solid fa-circle-check" aria-hidden="true" />{roleMessage}</p>
          <h1 id={title}><span className="squiggle-title">Event Ticket Booking System<svg aria-hidden="true" viewBox="0 0 240 14" preserveAspectRatio="none"><path d="M2 9C20 2 26 12 44 7S68 3 83 8s24 5 39 0 24-4 39 1 25 4 38-2 17-2 19 0" /></svg></span></h1>
          <p className="catalog-description">Explore upcoming concerts, conferences, sports, and theatre events. Search and filter by keyword, category, date, or price, book tickets before an event starts, and manage your reservations in one place.</p>
        </div>
        <div className="catalog-actions">
          <Button variant="outline" className="banner-action" aria-expanded={expanded} aria-controls={controls} onClick={onToggle}>
            <i className="green-500 fa-solid fa-sliders banner-icon" aria-hidden="true" /> Search &amp; Filter Events
            {filterCount > 0 && <span className="filter-count">{filterCount}</span>}
          </Button>
          {admin && <Button asChild variant="outline" className="banner-admin"><RouteLink to={routes.adminEvents}>Manage Events</RouteLink></Button>}
        </div>
      </div>
    </section>
  )
}
