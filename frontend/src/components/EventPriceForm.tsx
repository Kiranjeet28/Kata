import { useState } from 'react'
import type { FormEvent } from 'react'
import { useEventBookings } from '../context/eventBookingState'
import type { Event } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { Button, Dialog, Feedback, Input } from './ui'

export function EventPriceForm({ event }: { event: Event }) {
  const { updateEvent } = useEventBookings()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (pending) return
    const price = Number(new FormData(formEvent.currentTarget).get('price'))
    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a valid price.')
      return
    }
    if (price === event.price) { setOpen(false); return }

    setPending(true)
    setError('')
    try {
      await updateEvent(event.id, { price })
      setSaved(true)
      setOpen(false)
    } catch (failure) {
      setError(normalizeApiError(failure).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button variant="outline" aria-haspopup="dialog" onClick={() => { setSaved(false); setError(''); setOpen(true) }}>Edit event</Button>
      {saved && <Feedback kind="success" message="Price updated." />}
      <Dialog title="Edit event" open={open} onClose={() => { if (!pending) setOpen(false) }}>
        <form onSubmit={submit} className="form-fields">
          <p>{event.name}</p>
          <Input label="Price" type="number" name="price" min={0} step="any" defaultValue={event.price} required />
          {error && <Feedback kind="error" message={error} />}
          <Button type="submit" loading={pending}>Save changes</Button>
        </form>
      </Dialog>
    </div>
  )
}
