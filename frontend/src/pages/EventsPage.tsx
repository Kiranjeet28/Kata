import { useEffect } from 'react'
import { BookTicketsForm } from '../components/BookTicketsForm'
import { EventCard } from '../components/EventCard'
import { EventSearchForm } from '../components/EventSearchForm'
import { StatusMessage } from '../components/StatusMessage'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { useEventBookings } from '../context/eventBookingState'
import { RouteLink } from '../routes/RouteLink'

export default function EventsPage({ searchMode = false }: { searchMode?: boolean }) {
  const { status: authStatus } = useAuth()
  const { catalog, search, loadEvents, searchEvents } = useEventBookings()
  const { data, status, error } = searchMode ? search : catalog

  useEffect(() => {
    if (searchMode) {
      void searchEvents({})
    } else {
      void loadEvents()
    }
  }, [loadEvents, searchEvents, searchMode])

  return (
    <section className="space-y-5">
      <h1 className="page-title">{searchMode ? 'Search events' : 'Upcoming events'}</h1>
      {searchMode && <EventSearchForm onSearch={(query) => { void searchEvents(query) }} />}
      {(status === 'idle' || status === 'loading') && <StatusMessage>Loading events…</StatusMessage>}
      {error && <StatusMessage error>{error.message}</StatusMessage>}
      {status === 'ready' && !data.events.length && <StatusMessage>No events found.</StatusMessage>}
      {data.events.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.events.map((event) => (
            <li key={event.id}>
              <EventCard event={event}>
                {authStatus === 'authenticated' && <BookTicketsForm eventId={event.id} />}
                {authStatus === 'unauthenticated' && <RouteLink to={routes.login}>Log in to book</RouteLink>}
              </EventCard>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
