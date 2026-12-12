import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useEventBookings } from '../context/eventBookingState'
import type { Event } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { StatusMessage } from './StatusMessage'

export function EventPriceForm({ event }: { event: Event }) {
  const id = useId()
  const { updateEvent } = useEventBookings()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (pending) return
    const price = Number(new FormData(formEvent.currentTarget).get('price'))
    if (!Number.isFinite(price) || price < 0 || price === event.price) return

    setPending(true)
    setMessage(null)
    try {
      await updateEvent(event.id, { price })
      setMessage({ text: 'Price updated.', error: false })
    } catch (error) {
      setMessage({ text: normalizeApiError(error).message, error: true })
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={id} className="grid gap-1 text-sm font-medium">
          Price
          <input key={event.price} id={id} type="number" name="price" min={0} step="any" defaultValue={event.price} required className="field w-28" />
        </label>
        <button type="submit" className="button" disabled={pending}>{pending ? 'Saving…' : 'Save price'}</button>
      </div>
      {message && <StatusMessage error={message.error}>{message.text}</StatusMessage>}
    </form>
  )
}
