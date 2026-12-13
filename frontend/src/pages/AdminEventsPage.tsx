import { useEffect, useState } from 'react'
import { CreateEventForm } from '../components/CreateEventForm'
import { EventManagementActions } from '../components/EventManagementActions'
import { PageSection } from '../components/PageSection'
import { Button, DataTable, Dialog, Feedback, SuccessNotification } from '../components/ui'
import { useEventBookings } from '../context/eventBookingState'
import { formatPrice } from '../utils/format'

export default function AdminEventsPage() {
  const { catalog, loadEvents } = useEventBookings()
  const [notice, setNotice] = useState('')
  const [adding, setAdding] = useState(false)
  const [pending, setPending] = useState(false)
  useEffect(() => { void loadEvents() }, [loadEvents])

  return (
    <PageSection title="Manage events">
      <div><Button aria-haspopup="dialog" onClick={() => setAdding(true)}>+ Add Event</Button></div>
      <Dialog title="Add Event" open={adding} closeDisabled={pending} onClose={() => setAdding(false)}>
        <CreateEventForm onPending={setPending} submitLabel="Add Event" onSuccess={() => { setAdding(false); setNotice('Event added.') }} />
      </Dialog>
      {notice && <SuccessNotification message={notice} onDismiss={() => setNotice('')} />}
      {(catalog.status === 'idle' || catalog.status === 'loading') && <Feedback kind="loading" message="Loading events…" loadingVariant="table" />}
      {catalog.error && <Feedback kind="error" message={catalog.error.message} action={<Button variant="outline" onClick={() => { void loadEvents(true) }}>Try again</Button>} />}
      {catalog.status === 'ready' && !catalog.data.events.length && <Feedback kind="empty" message="No upcoming events." />}
      {catalog.data.events.length > 0 && (
        <DataTable
          caption="Manage events"
          rows={catalog.data.events}
          columns={[
            { key: 'name', heading: 'Event' },
            { key: 'eventCode', heading: 'Event code' },
            { key: 'venue', heading: 'Venue' },
            { key: 'category', heading: 'Category' },
            { key: 'price', heading: 'Price', render: (event) => formatPrice(event.price) },
            { key: 'availableSeats', heading: 'Available seats' },
            { key: 'id', heading: 'Actions', render: (event) => <EventManagementActions event={event} onSuccess={setNotice} /> },
          ]}
        />
      )}
    </PageSection>
  )
}
