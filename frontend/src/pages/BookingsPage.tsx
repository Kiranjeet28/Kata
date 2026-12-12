import { useEffect, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { useEventBookings } from '../context/eventBookingState'
import { normalizeApiError } from '../utils/errors'
import { formatPrice } from '../utils/format'

export default function BookingsPage() {
  const { bookings, loadBookings, cancelBooking } = useEventBookings()
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => { void loadBookings() }, [loadBookings])

  async function cancel(id: string) {
    if (pending) return
    setPending(id)
    setError('')
    try {
      await cancelBooking(id)
    } catch (failure) {
      setError(normalizeApiError(failure).message)
    } finally {
      setPending(null)
    }
  }

  return (
    <section className="space-y-5">
      <h1 className="page-title">My bookings</h1>
      {(bookings.status === 'idle' || bookings.status === 'loading') && <StatusMessage>Loading bookings…</StatusMessage>}
      {bookings.error && <StatusMessage error>{bookings.error.message}</StatusMessage>}
      {error && <StatusMessage error>{error}</StatusMessage>}
      {bookings.status === 'ready' && !bookings.data.length && <StatusMessage>You have no bookings yet.</StatusMessage>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {bookings.data.map((booking) => (
          <li key={booking.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="break-all text-lg font-semibold">Booking {booking.id}</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt>Tickets</dt><dd>{booking.quantity}</dd>
              <dt>Total</dt><dd>{formatPrice(booking.total_price)}</dd>
              <dt>Status</dt><dd className="capitalize" aria-live="polite">{booking.status}</dd>
            </dl>
            {booking.status === 'confirmed' && (
              <button type="button" className="button-outline mt-4" disabled={pending !== null} onClick={() => { void cancel(booking.id) }}>
                {pending === booking.id ? 'Cancelling…' : 'Cancel booking'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
