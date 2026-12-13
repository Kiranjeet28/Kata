import { useEffect, useRef, useState } from 'react'
import { PageSection } from '../components/PageSection'
import { Button, ConfirmDialog, DataTable, ErrorMessage, Feedback, SuccessNotification } from '../components/ui'
import { CountedFilters } from '../components/CountedFilters'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { useEventBookings } from '../context/eventBookingState'
import { useEventClock } from '../context/useEventClock'
import { RouteLink } from '../routes/RouteLink'
import type { Booking, BookingStatus } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { formatPrice } from '../utils/format'

const bookingFilters = [
  { value: 'all', label: 'All bookings' },
  { value: 'confirmed', label: 'Confirmed bookings' },
  { value: 'cancelled', label: 'Cancelled bookings' },
] as const

export default function BookingsPage() {
  const { user } = useAuth()
  const { bookings, catalog, loadBookings, loadEvents, cancelBooking } = useEventBookings()
  const [selected, setSelected] = useState<Booking | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [cancelled, setCancelled] = useState(false)
  const [filter, setFilter] = useState<'all' | BookingStatus>('all')
  const cancellationNotice = useRef<HTMLDivElement>(null)
  const events = new Map(catalog.data.events.map((event) => [event.id, event]))
  const userBookings = bookings.data.filter((booking) => booking.user_id === user?.id)
  const counts = {
    all: userBookings.length,
    confirmed: userBookings.filter((booking) => booking.status === 'confirmed').length,
    cancelled: userBookings.filter((booking) => booking.status === 'cancelled').length,
  }
  const rows = userBookings
    .filter((booking) => filter === 'all' || booking.status === filter)
    .sort((left, right) => Date.parse(right.booking_date) - Date.parse(left.booking_date))
  const eventDates = bookings.data.map((booking) => cancellationDate(booking) ?? '')
  const now = useEventClock(eventDates)

  useEffect(() => { void loadBookings(); void loadEvents() }, [loadBookings, loadEvents])
  useEffect(() => { if (cancelled) cancellationNotice.current?.focus() }, [cancelled])

  async function confirmCancellation(time: number) {
    if (!selected || pending) return
    setError('')
    if (!canCancel(selected, time)) {
      setError('This booking is no longer eligible for cancellation.')
      return
    }
    setPending(true)
    try {
      await cancelBooking(selected.id)
      setCancelled(true)
      setSelected(null)
    } catch (failure) {
      setError(normalizeApiError(failure).message)
    } finally {
      setPending(false)
    }
  }

  function cancellationDate(booking: Booking) {
    return booking.currentEventDateTime ?? booking.event?.date ?? events.get(booking.event_id)?.date
  }

  function canCancel(booking: Booking, time: number) {
    const date = cancellationDate(booking)
    return booking.user_id === user?.id && booking.status === 'confirmed' && (!date || Date.parse(date) > time)
  }

  function cancellationAction(row: Booking) {
    return row.status === 'confirmed' && (
      <Button variant="outline" disabled={!canCancel(row, now)} aria-haspopup="dialog" onClick={() => { setError(''); setCancelled(false); setSelected(row) }}>Cancel booking</Button>
    )
  }

  return (
    <PageSection title="My bookings">
      <CountedFilters<'all' | BookingStatus> label="Booking status" options={bookingFilters.map((option) => ({ ...option, count: bookings.status === 'ready' ? counts[option.value] : undefined }))} selected={filter} onChange={setFilter} />
      {(bookings.status === 'idle' || bookings.status === 'loading') && <Feedback kind="loading" message="Loading bookings…" loadingVariant="table" />}
      {bookings.error && <Feedback kind="error" message={bookings.error.message} action={<Button variant="outline" onClick={() => { void loadBookings() }}>Try again</Button>} />}
      {cancelled && <div ref={cancellationNotice} tabIndex={-1}><SuccessNotification message="Your booking was cancelled." /></div>}
      {bookings.status === 'ready' && !rows.length && (
        <Feedback kind="empty" message={filter === 'all' ? 'You have no bookings yet.' : `You have no ${filter} bookings.`} action={filter === 'all' ? <Button asChild><RouteLink to={routes.events}>Browse events</RouteLink></Button> : undefined} />
      )}
      {rows.length > 0 && (
        <div className="booking-table-view"><DataTable
          caption="My bookings"
          rows={rows}
          columns={[
            { key: 'id', heading: 'Booking', render: (row) => {
              const event = row.event ?? events.get(row.event_id)
              return <div className="min-w-36"><p className="font-semibold">{event?.name ?? 'Event booking'}</p>{event?.date && <time dateTime={event.date} className="block text-muted">{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>}</div>
            } },
            { key: 'quantity', heading: 'Tickets', render: (row) => <span className="booking-ticket-count">{row.quantity}</span> },
            { key: 'total_price', heading: 'Total', render: (row) => formatPrice(row.total_price) },
            { key: 'booking_date', heading: 'Booked', render: (row) => <time dateTime={row.booking_date}>{new Date(row.booking_date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time> },
            { key: 'status', heading: 'Status', render: (row) => <span className="booking-status" data-status={row.status}>{row.status}</span> },
            { key: 'event_id', heading: 'Action', render: cancellationAction },
          ]}
        /></div>
      )}
      {rows.length > 0 && <ul className="booking-mobile-list" aria-label="My bookings">
        {rows.map((row) => {
          const event = row.event ?? events.get(row.event_id)
          return <li key={row.id}>
            <article className="booking-card">
              <div className="booking-card-heading"><div><h2>{event?.name ?? 'Event booking'}</h2>{event?.date && <time className="text-muted" dateTime={event.date}>{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>}</div><span className="booking-status" data-status={row.status}>{row.status}</span></div>
              <dl className="booking-card-details">
                <div><dt>Tickets</dt><dd className="booking-ticket-count">{row.quantity}</dd></div>
                <div><dt>Total</dt><dd>{formatPrice(row.total_price)}</dd></div>
                <div><dt>Booked</dt><dd><time dateTime={row.booking_date}>{new Date(row.booking_date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></dd></div>
              </dl>
              {cancellationAction(row)}
            </article>
          </li>
        })}
      </ul>}
      <ConfirmDialog
        title="Cancel booking"
        description="Cancel this booking? This can't be undone."
        confirmLabel="Confirm cancellation"
        cancelLabel="Keep booking"
        open={selected !== null}
        pending={pending}
        onConfirm={() => { void confirmCancellation(Date.now()) }}
        onCancel={() => setSelected(null)}
      >
        {error && <ErrorMessage error={error} variant="inline" />}
      </ConfirmDialog>
    </PageSection>
  )
}
