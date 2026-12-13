import { useEffect, useId, useState } from 'react'
import { BookTicketsForm } from '../components/BookTicketsForm'
import { CatalogBanner } from '../components/CatalogBanner'
import { CountedFilters } from '../components/CountedFilters'
import { EventCard } from '../components/EventCard'
import { EventFilterDrawer } from '../components/EventFilterDrawer'
import { EventSearchForm } from '../components/EventSearchForm'
import { PageSection } from '../components/PageSection'
import { TicketButton } from '../components/TicketButton'
import { Button, Feedback } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useEventBookings } from '../context/eventBookingState'
import { useEventClock } from '../context/useEventClock'
import type { Event, EventQuery } from '../types/api'
import { emptyEventFilters, matchesEvent } from '../utils/eventFilters'
import { canManageEvents } from '../utils/permissions'

const tabs = ['All Events', 'Available', 'Previously Booked'] as const

export default function EventsPage({ searchMode = false }: { searchMode?: boolean }) {
  const { user, status: authStatus } = useAuth()
  const { catalog, search, bookings, loadEvents, searchEvents, loadBookings } = useEventBookings()
  const [query, setQuery] = useState<EventQuery>({})
  const [filters, setFilters] = useState(emptyEventFilters)
  const [expanded, setExpanded] = useState(false)
  const [tab, setTab] = useState<(typeof tabs)[number]>('All Events')
  const drawerId = useId()
  const filterCount = Object.values(filters).filter((value) => value.trim()).length
  const { data, status, error } = searchMode ? search : catalog
  const previous = tab === 'Previously Booked' && user !== null
  const bookingBusy = previous && (bookings.status === 'idle' || bookings.status === 'loading')
  const busy = status === 'idle' || status === 'loading' || bookingBusy
  const now = useEventClock(data.events.map((event) => event.date))

  const matchingEvents = searchMode ? data.events : data.events.filter((event) => matchesEvent(event, filters))
  const availableEvents = matchingEvents.filter((event) => event.availableSeats > 0 && Date.parse(event.date) > now)
  const eventCatalog = new Map(data.events.map((event) => [event.id, event]))
  const previouslyBooked = new Map<string, Event>()
  if (user && !searchMode) {
    for (const booking of bookings.data) {
      if (booking.user_id !== user.id) continue
      const current = eventCatalog.get(booking.event_id)
      const snapshot = booking.event
      if (current) {
        previouslyBooked.set(current.id, current)
      } else if (snapshot?.eventCode && snapshot.venue && snapshot.category) {
        const historical: Event = {
          id: booking.event_id, eventCode: snapshot.eventCode, name: snapshot.name, venue: snapshot.venue,
          category: snapshot.category, date: snapshot.date, price: booking.total_price / booking.quantity, availableSeats: 0,
        }
        previouslyBooked.set(historical.id, historical)
      }
    }
  }
  const bookedEvents = [...previouslyBooked.values()].filter((event) => matchesEvent(event, filters))
  const visibleEvents = previous ? bookedEvents : tab === 'Available' ? availableEvents : matchingEvents
  const counts = {
    'All Events': status === 'ready' ? matchingEvents.length : undefined,
    Available: status === 'ready' ? availableEvents.length : undefined,
    'Previously Booked': bookings.status === 'ready' && status === 'ready' ? bookedEvents.length : undefined,
  }

  useEffect(() => {
    if (searchMode) void searchEvents(query)
    else void loadEvents()
  }, [loadEvents, query, searchEvents, searchMode])

  useEffect(() => { if (user && !searchMode) void loadBookings() }, [loadBookings, searchMode, user])

  function refresh() {
    if (searchMode) void searchEvents(query, true)
    else void loadEvents(true)
  }

  return (
    <>
      {!searchMode && <CatalogBanner admin={canManageEvents(user?.role ?? null)} authenticated={authStatus === 'authenticated'} expanded={expanded} controls={drawerId} filterCount={filterCount} onToggle={() => setExpanded(!expanded)} />}
      <div className={searchMode ? undefined : 'catalog-content'}>
      <PageSection title={searchMode ? 'Search events' : 'Upcoming events'} headingLevel={searchMode ? 1 : 2}>
      {searchMode && <EventSearchForm onSearch={setQuery} />}
      {!searchMode && (
        <>
          <EventFilterDrawer id={drawerId} open={expanded} filters={filters} count={filterCount} onChange={setFilters} />
          <div className="catalog-toolbar">
            <CountedFilters<(typeof tabs)[number]> label="Event availability" options={tabs.slice(0, user ? 3 : 2).map((option) => ({ value: option, label: option, count: counts[option] }))} selected={tab} onChange={setTab} />
            {!busy && !error && <p className="text-caption text-muted" aria-live="polite">{visibleEvents.length} {visibleEvents.length === 1 ? 'event' : 'events'}</p>}
          </div>
        </>
      )}
      <div aria-busy={busy || undefined} className="grid gap-4">
        {busy && <Feedback kind="loading" message="Loading events…" loadingVariant="card" />}
        {error && <Feedback kind="error" message={error.message} action={<Button variant="outline" onClick={refresh}>Try again</Button>} />}
        {previous && bookings.error && <Feedback kind="error" message={bookings.error.message} action={<Button variant="outline" onClick={() => { void loadBookings() }}>Retry bookings</Button>} />}
        {status === 'ready' && !bookingBusy && !(previous && bookings.error) && !visibleEvents.length && (
          <Feedback
            kind="empty"
            message={searchMode || filterCount ? 'No events match your search.' : previous ? 'You have not booked any events yet.' : tab === 'Available' ? 'No events with available tickets.' : 'No upcoming events.'}
            action={filterCount ? <Button variant="outline" onClick={() => setFilters(emptyEventFilters)}>Clear filters</Button> : <Button variant="outline" onClick={refresh}>Refresh events</Button>}
          />
        )}
        {visibleEvents.length > 0 && (
          <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEvents.map((event) => (
              <li key={event.id} className="min-w-0">
                <EventCard event={event} showEventCode>
                  {authStatus === 'authenticated' && <BookTicketsForm event={event} now={now} />}
                  {authStatus === 'unauthenticated' && <TicketButton price={event.price} guest unavailable={Date.parse(event.date) <= now ? 'Event Started' : event.availableSeats <= 0 ? 'Sold Out' : undefined} />}
                </EventCard>
              </li>
            ))}
          </ul>
        )}
      </div>
      </PageSection>
      </div>
    </>
  )
}
