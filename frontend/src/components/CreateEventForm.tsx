import { useState } from 'react'
import { useEventBookingActions } from '../context/eventBookingState'
import type { CreateEventInput } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { EventForm } from './EventForm'

export function CreateEventForm({ onSuccess, onPending, submitLabel = 'Create event' }: {
  onSuccess(): void; onPending?(pending: boolean): void; submitLabel?: string
}) {
  const { createEvent } = useEventBookingActions()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(input: CreateEventInput) {
    if (pending) return
    setPending(true)
    onPending?.(true)
    setError('')
    try {
      await createEvent(input)
      onSuccess()
    } catch (failure) {
      setError(normalizeApiError(failure).message)
    } finally {
      setPending(false)
      onPending?.(false)
    }
  }

  return <EventForm pending={pending} error={error} submitLabel={submitLabel} onSubmit={submit} />
}
