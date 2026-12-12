import { useState } from 'react'
import type { FormEvent } from 'react'
import { PageSection } from '../components/PageSection'
import { Button, ErrorMessage, Form, Input, Select } from '../components/ui'
import { eventCategoryOptions, routes } from '../config/app'
import { useEventBookings } from '../context/eventBookingState'
import { navigate } from '../routes/navigation'
import { RouteLink } from '../routes/RouteLink'
import { eventCategories } from '../types/api'
import { normalizeApiError } from '../utils/errors'

export default function CreateEventPage() {
  const { createEvent } = useEventBookings()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const venue = String(form.get('venue') ?? '').trim()
    const category = eventCategories.find((value) => value === form.get('category'))
    const date = new Date(String(form.get('date')))
    const priceText = String(form.get('price') ?? '')
    const price = Number(priceText)
    const seatCount = String(form.get('availableSeats') ?? '')
    const availableSeats = Number(seatCount)
    if (!name || !venue || !category || !Number.isFinite(date.getTime()) ||
        priceText === '' || !Number.isFinite(price) || price < 0 ||
        seatCount === '' || !Number.isSafeInteger(availableSeats) || availableSeats < 0) {
      setError('Enter the event details, a valid price, and a whole number of available seats.')
      return
    }

    setPending(true)
    setError('')
    try {
      await createEvent({ name, venue, category, date: date.toISOString(), price, availableSeats })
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
          <Select label="Category" name="category" options={eventCategoryOptions} placeholder="Choose a category" required />
          <Input label="Date and time" name="date" type="datetime-local" required />
          <Input label="Price" name="price" type="number" min={0} step="any" required />
          <Input label="Available seats" name="availableSeats" type="number" min={0} step={1} required />
          {error && <ErrorMessage error={error} variant="inline" />}
          <Button type="submit" loading={pending}>Create event</Button>
        </Form>
        <RouteLink to={routes.adminEvents}>Back to manage events</RouteLink>
      </PageSection>
    </div>
  )
}
