import { useId } from 'react'
import { routes } from '../config/app'
import { RouteLink } from '../routes/RouteLink'
import { Button } from './ui'

export function CatalogBanner({ admin, expanded, controls, filterCount, onToggle }: {
  admin: boolean; expanded: boolean; controls: string; filterCount: number; onToggle(): void
}) {
  const title = useId()
  return (
    <section className="catalog-banner" aria-labelledby={title}>
      <div className="page-shell catalog-banner-inner">
        <div className="catalog-intro">
          <p className="catalog-kicker"><span aria-hidden="true" /> Event discovery</p>
          <h1 id={title}>Find your next<br className="hidden sm:block" /> experience.</h1>
          <p className="catalog-description">Browse upcoming events, find what fits, and book your tickets. Manage all your reservations in one place.</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="banner-action" aria-expanded={expanded} aria-controls={controls} onClick={onToggle}>
              <span className="filter-mark" aria-hidden="true" /> Search &amp; Filter Events
              {filterCount > 0 && <span className="filter-count">{filterCount}</span>}
            </Button>
            {admin && <Button asChild variant="outline" className="banner-admin"><RouteLink to={routes.adminEvents}>Manage Events</RouteLink></Button>}
          </div>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-ticket art-ticket-back" />
          <div className="art-ticket art-ticket-front"><span className="art-star">✳</span><span className="art-perforation" /><span className="art-bars" /></div>
        </div>
      </div>
    </section>
  )
}
