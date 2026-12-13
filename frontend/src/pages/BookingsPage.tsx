import { useEffect, useRef, useState } from 'react'
import { PageSection } from '../components/PageSection'
import { Button, ConfirmationDialog, DataTable, ErrorMessage, Feedback, SuccessNotification } from '../components/ui'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { useEventBookings } from '../context/eventBookingState'
import { useEventClock } from '../context/useEventClock'
import { RouteLink } from '../routes/RouteLink'
import type { Booking, BookingStatus } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { formatPrice } from '../utils/format'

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
  const rows = bookings.data.filter((booking) => booking.user_id === user?.id && (filter === 'all' || booking.status === filter))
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

  return (
    <PageSection title="My bookings">
      <div role="group" aria-label="Booking status" className="quick-filters justify-self-start">
        {(['all', 'confirmed', 'cancelled'] as const).map((option) => (
          <button type="button" key={option} aria-pressed={filter === option} onClick={() => setFilter(option)}>{option[0].toUpperCase() + option.slice(1)} bookings</button>
        ))}
      </div>
      {(bookings.status === 'idle' || bookings.status === 'loading') && <Feedback kind="loading" message="Loading bookings…" loadingVariant="table" />}
      {bookings.error && <Feedback kind="error" message={bookings.error.message} action={<Button variant="outline" onClick={() => { void loadBookings() }}>Try again</Button>} />}
      {cancelled && <div ref={cancellationNotice} tabIndex={-1}><SuccessNotification message="Your booking was cancelled." /></div>}
      {bookings.status === 'ready' && !rows.length && (
        <Feedback kind="empty" message={filter === 'all' ? 'You have no bookings yet.' : `You have no ${filter} bookings.`} action={filter === 'all' ? <Button asChild><RouteLink to={routes.events}>Browse events</RouteLink></Button> : undefined} />
      )}
      {rows.length > 0 && (
        <DataTable
          caption="My bookings"
          rows={rows}
          columns={[
            { key: 'id', heading: 'Booking', render: (row) => {
              const event = row.event ?? events.get(row.event_id)
              return <div className="min-w-36"><p className="font-semibold">{event?.name ?? 'Event booking'}</p>{event?.date && <time dateTime={event.date} className="block text-muted">{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>}<p className="break-all text-muted">{row.id}</p></div>
            } },
            { key: 'quantity', heading: 'Tickets' },
            { key: 'total_price', heading: 'Total', render: (row) => formatPrice(row.total_price) },
            { key: 'status', heading: 'Status', render: (row) => <span className="booking-status" data-status={row.status}>{row.status}</span> },
            { key: 'event_id', heading: 'Action', render: (row) => row.status === 'confirmed' && (
              <Button variant="outline" disabled={!canCancel(row, now)} aria-haspopup="dialog" onClick={() => { setError(''); setCancelled(false); setSelected(row) }}>Cancel booking</Button>
            ) },
          ]}
        />
      )}
      <ConfirmationDialog
        title="Cancel booking"
        description="Cancel this booking and return its tickets to the event?"
        confirmLabel="Confirm cancellation"
        cancelLabel="Keep booking"
        open={selected !== null}
        pending={pending}
        onConfirm={() => { void confirmCancellation(Date.now()) }}
        onCancel={() => setSelected(null)}
      >
        {error && <ErrorMessage error={error} variant="inline" />}
      </ConfirmationDialog>
    </PageSection>
  )
}
