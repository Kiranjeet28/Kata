import { useEffect, useState } from 'react'
import { PageSection } from '../components/PageSection'
import { Button, DataTable, Dialog, Feedback } from '../components/ui'
import { routes } from '../config/app'
import { useEventBookings } from '../context/eventBookingState'
import { RouteLink } from '../routes/RouteLink'
import type { Booking } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { formatPrice } from '../utils/format'

export default function BookingsPage() {
  const { bookings, loadBookings, cancelBooking } = useEventBookings()
  const [selected, setSelected] = useState<Booking | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [cancelled, setCancelled] = useState(false)

  useEffect(() => { void loadBookings() }, [loadBookings])

  async function confirmCancellation() {
    if (!selected || pending) return
    setPending(true)
    setError('')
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

  return (
    <PageSection title="My bookings">
      {(bookings.status === 'idle' || bookings.status === 'loading') && <Feedback kind="loading" message="Loading bookings…" />}
      {bookings.error && <Feedback kind="error" message={bookings.error.message} action={<Button variant="outline" onClick={() => { void loadBookings() }}>Try again</Button>} />}
      {cancelled && <Feedback kind="success" message="Your booking was cancelled." />}
      {bookings.status === 'ready' && !bookings.data.length && (
        <Feedback kind="empty" message="You have no bookings yet." action={<RouteLink to={routes.events}>Browse events</RouteLink>} />
      )}
      {bookings.data.length > 0 && (
        <DataTable
          caption="My bookings"
          rows={bookings.data}
          columns={[
            { key: 'id', heading: 'Booking', render: (row) => <span className="break-all">{row.id}</span> },
            { key: 'quantity', heading: 'Tickets' },
            { key: 'total_price', heading: 'Total', render: (row) => formatPrice(row.total_price) },
            { key: 'status', heading: 'Status', render: (row) => <span className="capitalize">{row.status}</span> },
            { key: 'event_id', heading: 'Action', render: (row) => row.status === 'confirmed' && (
              <Button variant="outline" aria-haspopup="dialog" onClick={() => { setError(''); setCancelled(false); setSelected(row) }}>Cancel booking</Button>
            ) },
          ]}
        />
      )}
      <Dialog title="Cancel booking" open={selected !== null} onClose={() => { if (!pending) setSelected(null) }}>
        <div className="grid gap-3">
          <p>Cancel this booking and return its tickets to the event?</p>
          {error && <Feedback kind="error" message={error} />}
          <Button variant="destructive" loading={pending} onClick={() => { void confirmCancellation() }}>Confirm cancellation</Button>
        </div>
      </Dialog>
    </PageSection>
  )
}
