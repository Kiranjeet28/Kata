import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useState } from 'react'
import { CatalogBanner } from '../components/CatalogBanner'
import { CatalogEvent } from '../components/CatalogEvent'
import { CountedFilters } from '../components/CountedFilters'
import { EventFilterDrawer } from '../components/EventFilterDrawer'
import { PageSection } from '../components/PageSection'
import { Button, Feedback } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useEventBookings } from '../context/eventBookingState'
import { useEventClock } from '../context/useEventClock'
import type { Booking, Event, EventQuery } from '../types/api'
import { createEventFilter, emptyEventFilters } from '../utils/eventFilters'
import { canManageEvents } from '../utils/permissions'

const tabs = ['All Events', 'Available', 'Previously Booked'] as const
const EventSearchForm = lazy(() => import('../components/EventSearchForm').then(({ EventSearchForm }) => ({ default: EventSearchForm })))

function getPreviouslyBookedEvents(events: Event[], bookings: Booking[], userId: string) {
  const eventsById = new Map(events.map((event) => [event.id, event]))
  const bookedEvents = new Map<string, Event>()

  for (const booking of bookings) {
    if (booking.user_id !== userId || bookedEvents.has(booking.event_id)) continue
    const current = eventsById.get(booking.event_id)
    const snapshot = booking.event
    if (current) {
      bookedEvents.set(current.id, current)
    } else if (snapshot?.eventCode && snapshot.venue && snapshot.category) {
      bookedEvents.set(booking.event_id, {
        id: booking.event_id, eventCode: snapshot.eventCode, name: snapshot.name, venue: snapshot.venue,
        category: snapshot.category, date: snapshot.date, price: booking.total_price / booking.quantity, availableSeats: 0,
      })
    }
  }

  return [...bookedEvents.values()]
}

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

  const matchesFilter = useMemo(() => createEventFilter(filters), [filters])
  const matchingEvents = useMemo(() => searchMode ? data.events : data.events.filter(matchesFilter), [data.events, matchesFilter, searchMode])
  const availableEvents = useMemo(() => matchingEvents.filter((event) => event.availableSeats > 0 && Date.parse(event.date) > now), [matchingEvents, now])
  const userId = user?.id
  const previouslyBooked = useMemo(() => userId && !searchMode ? getPreviouslyBookedEvents(data.events, bookings.data, userId) : [], [bookings.data, data.events, searchMode, userId])
  const bookedEvents = useMemo(() => previouslyBooked.filter(matchesFilter), [previouslyBooked, matchesFilter])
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

  const refresh = useCallback((force = false) => {
    if (searchMode) void searchEvents(query, force)
    else void loadEvents(force)
  }, [loadEvents, query, searchEvents, searchMode])

  return (
    <>
      {!searchMode && <CatalogBanner admin={canManageEvents(user?.role ?? null)} authenticated={authStatus === 'authenticated'} expanded={expanded} controls={drawerId} filterCount={filterCount} onToggle={() => setExpanded(!expanded)} />}
      <div className={searchMode ? undefined : 'catalog-content'}>
      <PageSection title={searchMode ? 'Search events' : 'Upcoming events'} headingLevel={searchMode ? 1 : 2}>
      {searchMode && <Suspense fallback={<Feedback kind="loading" message="Loading filters…" />}><EventSearchForm onSearch={setQuery} /></Suspense>}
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
        {error && <Feedback kind="error" message={error.message} action={<Button variant="outline" onClick={() => refresh(true)}>Try again</Button>} />}
        {previous && bookings.error && <Feedback kind="error" message={bookings.error.message} action={<Button variant="outline" onClick={() => { void loadBookings() }}>Retry bookings</Button>} />}
        {status === 'ready' && !bookingBusy && !(previous && bookings.error) && !visibleEvents.length && (
          <Feedback
            kind="empty"
            message={searchMode || filterCount ? 'No events match your search.' : previous ? 'You have not booked any events yet.' : tab === 'Available' ? 'No events with available tickets.' : 'No upcoming events.'}
            action={filterCount ? <Button variant="outline" onClick={() => setFilters(emptyEventFilters)}>Clear filters</Button> : <Button variant="outline" onClick={() => refresh(true)}>Refresh events</Button>}
          />
        )}
        {visibleEvents.length > 0 && (
          <ul className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEvents.map((event) => (
              <CatalogEvent key={event.id} event={event} authStatus={authStatus} now={now} onBooked={refresh} />
            ))}
          </ul>
        )}
      </div>
      </PageSection>
      </div>
    </>
  )
}
