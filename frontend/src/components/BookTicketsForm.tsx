import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useEventBookings } from '../context/eventBookingState'
import { normalizeApiError } from '../utils/errors'
import { StatusMessage } from './StatusMessage'

export function BookTicketsForm({ eventId }: { eventId: string }) {
  const id = useId()
  const { createBooking } = useEventBookings()
  const retry = useRef<{ quantity: number; key: string } | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const quantity = Number(new FormData(event.currentTarget).get('quantity'))
    if (!Number.isSafeInteger(quantity) || quantity < 1) return

    setPending(true)
    setMessage(null)
    try {
      if (retry.current?.quantity !== quantity) retry.current = { quantity, key: crypto.randomUUID() }
      await createBooking({ eventId, quantity }, retry.current.key)
      retry.current = null
      setMessage({ text: 'Booking confirmed.', error: false })
    } catch (error) {
      const normalized = normalizeApiError(error)
      if (normalized.status !== null && normalized.status < 500) retry.current = null
      setMessage({ text: normalized.message, error: true })
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={id} className="grid gap-1 text-sm font-medium">
          Tickets
          <input id={id} name="quantity" type="number" min={1} step={1} required defaultValue={1} className="field w-20" />
        </label>
        <button type="submit" className="button" disabled={pending}>{pending ? 'Booking…' : 'Book tickets'}</button>
      </div>
      {message && <StatusMessage error={message.error}>{message.text}</StatusMessage>}
    </form>
  )
}
