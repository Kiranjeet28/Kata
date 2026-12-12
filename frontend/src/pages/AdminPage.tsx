import { useEffect } from 'react'
import { EventCard } from '../components/EventCard'
import { EventPriceForm } from '../components/EventPriceForm'
import { StatusMessage } from '../components/StatusMessage'
import { useEventBookings } from '../context/eventBookingState'

export default function AdminPage() {
  const { catalog, loadEvents } = useEventBookings()

  useEffect(() => { void loadEvents() }, [loadEvents])

  return (
    <section className="space-y-5">
      <h1 className="page-title">Admin events</h1>
      {(catalog.status === 'idle' || catalog.status === 'loading') && <StatusMessage>Loading events…</StatusMessage>}
      {catalog.error && <StatusMessage error>{catalog.error.message}</StatusMessage>}
      {catalog.status === 'ready' && !catalog.data.events.length && <StatusMessage>No events found.</StatusMessage>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {catalog.data.events.map((event) => (
          <li key={event.id}><EventCard event={event}><EventPriceForm event={event} /></EventCard></li>
        ))}
      </ul>
    </section>
  )
}
