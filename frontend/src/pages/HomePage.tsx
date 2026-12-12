import { PageSection } from '../components/PageSection'
import { routes } from '../config/app'
import { RouteLink } from '../routes/RouteLink'

export default function HomePage() {
  return (
    <PageSection title="Kata Tickets">
      <div className="grid gap-3 rounded-xl border border-border bg-surface p-5 sm:p-8">
        <p>Browse upcoming events and manage your tickets in one place.</p>
        <RouteLink to={routes.events} className="font-semibold">Browse events</RouteLink>
      </div>
    </PageSection>
  )
}
