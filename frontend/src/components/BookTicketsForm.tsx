import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useEventBookingActions } from '../context/eventBookingState'
import type { Event } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { formatPrice } from '../utils/format'
import { TicketButton } from './TicketButton'
import { Button, Dialog, ErrorMessage, Form, Input, SuccessNotification } from './ui'

export function BookTicketsForm({ event, now, onBooked }: { event: Event; now: number; onBooked?(): void }) {
  const { createBooking } = useEventBookingActions()
  const retry = useRef<{ quantity: number; key: string } | null>(null)
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [tickets, setTickets] = useState('1')
  const started = Date.parse(event.date) <= now
  const unavailable = started ? 'Event Started' : event.availableSeats <= 0 ? 'Sold Out' : undefined
  const bookingError = started ? 'This event has already started.' : error
  const quantity = Number(tickets)
  const quantityValid = Number.isSafeInteger(quantity) && quantity > 0 && quantity <= event.availableSeats

  function adjustQuantity(change: -1 | 1) {
    const next = Number.isSafeInteger(quantity) ? quantity + change : 1
    setTickets(String(Math.max(1, Math.min(event.availableSeats, next))))
    setError('')
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (pending) return
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      setError('Enter a whole number of tickets greater than zero.')
      return
    }
    if (Date.parse(event.date) <= Date.now()) {
      setError('This event has already started.')
      return
    }
    if (quantity > event.availableSeats && retry.current?.quantity !== quantity) {
      setError(`There ${event.availableSeats === 1 ? 'is only 1 seat' : `are only ${event.availableSeats} seats`} available.`)
      return
    }

    setPending(true)
    setError('')
    try {
      if (retry.current?.quantity !== quantity) retry.current = { quantity, key: crypto.randomUUID() }
      await createBooking({ eventId: event.id, quantity }, retry.current.key)
      retry.current = null
      setConfirmed(true)
      setOpen(false)
      onBooked?.()
    } catch (failure) {
      const normalized = normalizeApiError(failure)
      if (normalized.status !== null && normalized.status < 500) retry.current = null
      setError(normalized.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-3">
      <TicketButton price={event.price} unavailable={unavailable} onBook={() => { setError(''); setConfirmed(false); setTickets('1'); setOpen(true) }} />
      {confirmed && <SuccessNotification message="Booking confirmed." onDismiss={() => setConfirmed(false)} />}
      <Dialog title="Book tickets" open={open} closeDisabled={pending} onClose={() => setOpen(false)}>
        <Form pending={pending} onSubmit={submit} noValidate>
          <div><p className="font-semibold">{event.name}</p><p className="text-caption text-muted">{formatPrice(event.price)} per ticket · {event.availableSeats} available</p></div>
          <div className="booking-quantity">
            <Button variant="outline" size="icon" aria-label="Remove one ticket" disabled={pending || started || !quantityValid || quantity <= 1} onClick={() => adjustQuantity(-1)}>−</Button>
            <Input label="Tickets" name="quantity" type="number" min={1} max={event.availableSeats} step={1} required value={tickets} onChange={(change) => setTickets(change.target.value)} />
            <Button variant="outline" size="icon" aria-label="Add one ticket" disabled={pending || started || event.availableSeats <= 0 || quantity >= event.availableSeats} onClick={() => adjustQuantity(1)}>+</Button>
          </div>
          {quantityValid && (
            <p aria-live="polite" className="flex justify-between rounded-lg bg-soft p-3 font-semibold"><span>Total</span>{formatPrice(event.price * quantity)}</p>
          )}
          {bookingError && <ErrorMessage error={bookingError} variant="inline" />}
          <Button type="submit" disabled={started} loading={pending}>Confirm booking</Button>
        </Form>
      </Dialog>
    </div>
  )
}
