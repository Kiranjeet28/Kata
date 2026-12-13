import { useEffect, useMemo, useState } from 'react'
import { CreateEventForm } from '../components/CreateEventForm'
import { EventCard } from '../components/EventCard'
import { EventManagementActions } from '../components/EventManagementActions'
import { PageSection } from '../components/PageSection'
import { Button, Dialog, Feedback, Input, SuccessNotification } from '../components/ui'
import { useEventBookings } from '../context/eventBookingState'

export default function AdminEventsPage() {
  const { catalog, loadEvents } = useEventBookings()
  const [notice, setNotice] = useState('')
  const [adding, setAdding] = useState(false)
  const [pending, setPending] = useState(false)
  const [query, setQuery] = useState('')
  useEffect(() => { void loadEvents() }, [loadEvents])
  const visibleEvents = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return catalog.data.events
    return catalog.data.events.filter((event) =>
      [event.name, event.venue, event.eventCode, event.category].some((value) => value.toLowerCase().includes(normalized)),
    )
  }, [catalog.data.events, query])
  const seatsTotal = catalog.data.events.reduce((total, event) => total + event.availableSeats, 0)

  return (
    <PageSection title="Manage events" action={<Button className="admin-add-event" aria-haspopup="dialog" onClick={() => setAdding(true)}><i className="fa-solid fa-plus" aria-hidden="true" /> Add Event</Button>}>
      <div className="admin-dashboard-tools">
        <div className="admin-dashboard-copy">
          <p>Keep your events, ticket inventory, and schedules in one place.</p>
          <div className="admin-event-stats" aria-label="Event summary">
            <div className="admin-stat"><i className="fa-solid fa-calendar-check" aria-hidden="true" /><span><strong>{catalog.data.events.length}</strong><small>Events</small></span></div>
            <div className="admin-stat"><i className="fa-solid fa-ticket" aria-hidden="true" /><span><strong>{seatsTotal}</strong><small>Seats available</small></span></div>
          </div>
        </div>
      </div>
      <Dialog title="Add Event" open={adding} closeDisabled={pending} onClose={() => setAdding(false)}>
        <CreateEventForm onPending={setPending} submitLabel="Add Event" onSuccess={() => { setAdding(false); setNotice('Event added.') }} />
      </Dialog>
      {notice && <SuccessNotification message={notice} onDismiss={() => setNotice('')} />}
      {(catalog.status === 'idle' || catalog.status === 'loading') && <Feedback kind="loading" message="Loading events…" loadingVariant="table" />}
      {catalog.error && <Feedback kind="error" message={catalog.error.message} action={<Button variant="outline" onClick={() => { void loadEvents(true) }}>Try again</Button>} />}
      {catalog.status === 'ready' && !catalog.data.events.length && <Feedback kind="empty" message="No upcoming events." />}
      {catalog.data.events.length > 0 && <div className="admin-event-list">
        <Input label="Find an event" type="search" placeholder="Search by name, venue, category, or event code" value={query} onChange={(change) => setQuery(change.target.value)} />
        {visibleEvents.length ? <ul className="admin-event-grid" aria-label="Managed events">
          {visibleEvents.map((event) => <li key={event.id} aria-label={`Event: ${event.name}`}>
            <EventCard event={event} showEventCode>
              <EventManagementActions event={event} onSuccess={setNotice} />
            </EventCard>
          </li>)}
        </ul> : <Feedback kind="empty" message="No events match your search." action={<Button variant="outline" onClick={() => setQuery('')}>Clear search</Button>} />}
      </div>}
    </PageSection>
  )
}
