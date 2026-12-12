import { useState } from 'react'
import type { FormEvent } from 'react'
import { PageSection } from '../components/PageSection'
import { Button, ErrorMessage, Form, Input } from '../components/ui'
import { routes } from '../config/app'
import { useEventBookings } from '../context/eventBookingState'
import { navigate } from '../routes/navigation'
import { RouteLink } from '../routes/RouteLink'
import { normalizeApiError } from '../utils/errors'

export default function CreateEventPage() {
  const { createEvent } = useEventBookings()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const venue = String(form.get('venue')).trim()
    const category = String(form.get('category')).trim()
    const date = new Date(String(form.get('date')))
    const price = Number(form.get('price'))
    if (!name || !venue || !category || !Number.isFinite(date.getTime()) || !Number.isFinite(price) || price < 0) {
      setError('Enter an event name, venue, category, date, and valid price.')
      return
    }

    setPending(true)
    setError('')
    try {
      await createEvent({ name, venue, category, date: date.toISOString(), price })
      navigate(routes.adminEvents, true)
    } catch (failure) {
      setError(normalizeApiError(failure).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="form-panel rounded-xl border border-border bg-surface p-6">
      <PageSection title="Create event">
        <Form pending={pending} onSubmit={submit}>
          <Input label="Event name" name="name" required />
          <Input label="Venue" name="venue" required />
          <Input label="Category" name="category" required />
          <Input label="Date and time" name="date" type="datetime-local" required />
          <Input label="Price" name="price" type="number" min={0} step="any" required />
          {error && <ErrorMessage error={error} variant="inline" />}
          <Button type="submit" loading={pending}>Create event</Button>
        </Form>
        <RouteLink to={routes.adminEvents}>Back to manage events</RouteLink>
      </PageSection>
    </div>
  )
}
