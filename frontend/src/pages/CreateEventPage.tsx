import { useState } from 'react'
import { EventForm } from '../components/EventForm'
import { PageSection } from '../components/PageSection'
import { routes } from '../config/app'
import { useEventBookings } from '../context/eventBookingState'
import { navigate } from '../routes/navigation'
import { RouteLink } from '../routes/RouteLink'
import type { CreateEventInput } from '../types/api'
import { normalizeApiError } from '../utils/errors'

export default function CreateEventPage() {
  const { createEvent } = useEventBookings()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(input: CreateEventInput) {
    if (pending) return

    setPending(true)
    setError('')
    try {
      await createEvent(input)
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
        <EventForm pending={pending} error={error} submitLabel="Create event" onSubmit={submit} />
        <RouteLink to={routes.adminEvents}>Back to manage events</RouteLink>
      </PageSection>
    </div>
  )
}
