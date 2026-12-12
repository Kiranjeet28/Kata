import { useEffect } from 'react'
import { EventPriceForm } from '../components/EventPriceForm'
import { PageSection } from '../components/PageSection'
import { Button, DataTable, Feedback } from '../components/ui'
import { routes } from '../config/app'
import { useEventBookings } from '../context/eventBookingState'
import { RouteLink } from '../routes/RouteLink'
import { formatPrice } from '../utils/format'

export default function AdminEventsPage() {
  const { catalog, loadEvents } = useEventBookings()
  useEffect(() => { void loadEvents() }, [loadEvents])

  return (
    <PageSection title="Manage events">
      <RouteLink to={routes.adminCreateEvent} className="font-semibold">Create event</RouteLink>
      {(catalog.status === 'idle' || catalog.status === 'loading') && <Feedback kind="loading" message="Loading events…" loadingVariant="table" />}
      {catalog.error && <Feedback kind="error" message={catalog.error.message} action={<Button variant="outline" onClick={() => { void loadEvents(true) }}>Try again</Button>} />}
      {catalog.status === 'ready' && !catalog.data.events.length && <Feedback kind="empty" message="No upcoming events." />}
      {catalog.data.events.length > 0 && (
        <DataTable
          caption="Manage events"
          rows={catalog.data.events}
          columns={[
            { key: 'name', heading: 'Event' },
            { key: 'venue', heading: 'Venue' },
            { key: 'category', heading: 'Category' },
            { key: 'price', heading: 'Price', render: (event) => formatPrice(event.price) },
            { key: 'id', heading: 'Action', render: (event) => <EventPriceForm event={event} /> },
          ]}
        />
      )}
    </PageSection>
  )
}
