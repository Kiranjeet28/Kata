import { useEffect } from 'react'
import { EventCard } from '../components/EventCard'
import { PageSection } from '../components/PageSection'
import { Card, Feedback } from '../components/ui'
import { routes } from '../config/app'
import { useEventBookings } from '../context/eventBookingState'
import { RouteLink } from '../routes/RouteLink'

export default function AdminPage() {
  const { catalog, loadEvents } = useEventBookings()
  useEffect(() => { void loadEvents() }, [loadEvents])
  const featured = catalog.data.events[0]

  return (
    <PageSection title="Admin dashboard">
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Events">
          <RouteLink to={routes.adminEvents}>Manage events</RouteLink>
        </Card>
        <Card title="Bookings">
          <RouteLink to={routes.adminBookings}>Booking oversight</RouteLink>
        </Card>
      </div>
      {featured && <EventCard event={featured} />}
      {catalog.error && <Feedback kind="error" message={catalog.error.message} />}
    </PageSection>
  )
}
