import { useEffect, useState } from 'react'
import { BookTicketsForm } from '../components/BookTicketsForm'
import { EventCard } from '../components/EventCard'
import { EventSearchForm } from '../components/EventSearchForm'
import { PageSection } from '../components/PageSection'
import { Button, Feedback } from '../components/ui'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { useEventBookings } from '../context/eventBookingState'
import { RouteLink } from '../routes/RouteLink'
import type { EventQuery } from '../types/api'

export default function EventsPage({ searchMode = false }: { searchMode?: boolean }) {
  const { status: authStatus } = useAuth()
  const { catalog, search, loadEvents, searchEvents } = useEventBookings()
  const [query, setQuery] = useState<EventQuery>({})
  const { data, status, error } = searchMode ? search : catalog
  const busy = status === 'idle' || status === 'loading'

  useEffect(() => {
    if (searchMode) void searchEvents(query)
    else void loadEvents()
  }, [loadEvents, query, searchEvents, searchMode])

  function refresh() {
    if (searchMode) void searchEvents(query, true)
    else void loadEvents(true)
  }

  return (
    <PageSection title={searchMode ? 'Search events' : 'Upcoming events'}>
      {searchMode && <EventSearchForm onSearch={setQuery} />}
      <div aria-busy={busy || undefined} className="grid gap-4">
        {busy && <Feedback kind="loading" message="Loading events…" loadingVariant="card" />}
        {error && <Feedback kind="error" message={error.message} action={<Button variant="outline" onClick={refresh}>Try again</Button>} />}
        {status === 'ready' && !data.events.length && (
          <Feedback
            kind="empty"
            message={searchMode ? 'No events match your search.' : 'No upcoming events.'}
            action={<Button variant="outline" onClick={refresh}>Refresh events</Button>}
          />
        )}
        {data.events.length > 0 && (
          <ul className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.events.map((event) => (
              <li key={event.id} className="min-w-0">
                <EventCard event={event}>
                  {authStatus === 'authenticated' && <BookTicketsForm eventId={event.id} eventName={event.name} />}
                  {authStatus === 'unauthenticated' && <RouteLink to={routes.login}>Log in to book</RouteLink>}
                </EventCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageSection>
  )
}
