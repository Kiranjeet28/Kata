import { useEffect, useId, useState } from 'react'
import { BookTicketsForm } from '../components/BookTicketsForm'
import { CatalogBanner } from '../components/CatalogBanner'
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

  const events = new Map(data.events.map((event) => [event.id, event]))
  const previouslyBooked = new Set<string>()
  if (previous) {
    for (const booking of bookings.data) {
      if (booking.user_id !== user.id) continue
      previouslyBooked.add(booking.event_id)
      const snapshot = booking.event
      if (!events.has(booking.event_id) && snapshot?.eventCode && snapshot.venue && snapshot.category) {
        const historical: Event = {
          id: booking.event_id, eventCode: snapshot.eventCode, name: snapshot.name, venue: snapshot.venue,
          category: snapshot.category, date: snapshot.date, price: booking.total_price / booking.quantity, availableSeats: 0,
        }
        events.set(historical.id, historical)
      }
    }
  }
  const visibleEvents = [...events.values()].filter((event) => {
    if (searchMode) return true
    if (previous && !previouslyBooked.has(event.id)) return false
    if (tab === 'Available' && (event.availableSeats <= 0 || Date.parse(event.date) <= now)) return false
    return matchesEvent(event, filters)
  })
  const availableCount = [...events.values()].filter((event) => event.availableSeats > 0 && Date.parse(event.date) > now && matchesEvent(event, filters)).length

  useEffect(() => {
    if (searchMode) void searchEvents(query)
    else void loadEvents()
  }, [loadEvents, query, searchEvents, searchMode])

  useEffect(() => { if (previous) void loadBookings() }, [loadBookings, previous])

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
            <div role="group" aria-label="Event availability" className="quick-filters">
              {tabs.slice(0, user ? 3 : 2).map((option) => {
                const count = option === 'All Events' ? data.events.length : option === 'Available' ? availableCount : previouslyBooked.size
                return <button key={option} type="button" aria-label={option} aria-pressed={option === tab} onClick={() => setTab(option)}>{option} <span className="filter-tab-count" aria-hidden="true">{count}</span></button>
              })}
            </div>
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
                <EventCard event={event}>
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
