import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useEventBookings } from '../context/eventBookingState'
import { normalizeApiError } from '../utils/errors'
import { Button, Dialog, Feedback, Input } from './ui'

export function BookTicketsForm({ eventId, eventName }: { eventId: string; eventName: string }) {
  const { createBooking } = useEventBookings()
  const retry = useRef<{ quantity: number; key: string } | null>(null)
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const quantity = Number(new FormData(event.currentTarget).get('quantity'))
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      setError('Enter a whole number of tickets greater than zero.')
      return
    }

    setPending(true)
    setError('')
    try {
      if (retry.current?.quantity !== quantity) retry.current = { quantity, key: crypto.randomUUID() }
      await createBooking({ eventId, quantity }, retry.current.key)
      retry.current = null
      setConfirmed(true)
      setOpen(false)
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
      <Button aria-haspopup="dialog" onClick={() => { setError(''); setConfirmed(false); setOpen(true) }}>Book tickets</Button>
      {confirmed && <Feedback kind="success" message="Booking confirmed." />}
      <Dialog title="Book tickets" open={open} onClose={() => { if (!pending) setOpen(false) }}>
        <form onSubmit={submit} className="form-fields">
          <p>{eventName}</p>
          <Input label="Tickets" name="quantity" type="number" min={1} step={1} required defaultValue={1} />
          {error && <Feedback kind="error" message={error} />}
          <Button type="submit" loading={pending}>Confirm booking</Button>
        </form>
      </Dialog>
    </div>
  )
}
