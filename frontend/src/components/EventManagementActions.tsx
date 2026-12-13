import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useEventBookingActions } from '../context/eventBookingState'
import type { CreateEventInput, Event, UpdateEventInput } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { EventForm } from './EventForm'
import { Button, ConfirmDialog, Dialog, ErrorMessage, Form, Input } from './ui'

type Action = 'Edit event' | 'Delete event' | 'Add seats'
const actions: Action[] = ['Edit event', 'Delete event', 'Add seats']
const actionIcons: Record<Action, string> = {
  'Edit event': 'fa-pen-to-square',
  'Delete event': 'fa-trash-can',
  'Add seats': 'fa-chair',
}

export function EventManagementActions({ event, onSuccess }: { event: Event; onSuccess(message: string): void }) {
  const { updateEvent, deleteEvent, addEventSeats } = useEventBookingActions()
  const [action, setAction] = useState<Action | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  async function save(operation: () => Promise<unknown>, success: string) {
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    setError('')
    try {
      await operation()
      onSuccess(success)
      setAction(null)
    } catch (failure) {
      setError(normalizeApiError(failure).message)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  function edit(input: CreateEventInput) {
    const change: UpdateEventInput = {}
    if (input.name !== event.name) change.name = input.name
    if (input.venue !== event.venue) change.venue = input.venue
    if (input.category !== event.category) change.category = input.category
    if (input.date !== event.date) change.date = input.date
    if (input.price !== event.price) change.price = input.price
    if (!Object.keys(change).length) { setAction(null); return }
    void save(() => updateEvent(event.id, change), 'Event updated.')
  }

  function addSeats(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    const seats = Number(new FormData(formEvent.currentTarget).get('seats'))
    if (!Number.isSafeInteger(seats) || seats < 1) {
      setError('Enter a positive whole number of seats.')
      return
    }
    void save(() => addEventSeats(event.id, seats), 'Seats added.')
  }

  return (
    <div className="admin-event-actions" role="group" aria-label={`Actions for ${event.name}`}>
      {actions.map((item) => (
        <Button key={item} size="icon" variant="outline" className="admin-icon-action" data-action={item === 'Delete event' ? 'delete' : item === 'Edit event' ? 'edit' : 'seats'} aria-label={item} title={item} aria-haspopup="dialog" onClick={() => { setError(''); setAction(item) }}>
          <i className={`fa-solid ${actionIcons[item]}`} aria-hidden="true" />
          <span className="sr-only">{item}</span>
        </Button>
      ))}
      <Dialog title="Edit event" open={action === 'Edit event'} closeDisabled={pending} onClose={() => setAction(null)}>
        <EventForm event={event} pending={pending} error={error} submitLabel="Save changes" onSubmit={edit} />
      </Dialog>
      <ConfirmDialog
        title="Delete event"
        description={`Delete ${event.name}? This can't be undone.`}
        open={action === 'Delete event'}
        pending={pending}
        confirmLabel="Confirm deletion"
        onConfirm={() => { void save(() => deleteEvent(event.id), 'Event deleted.') }}
        onCancel={() => setAction(null)}
      >
        {error && <ErrorMessage error={error} variant="inline" />}
      </ConfirmDialog>
      <Dialog title="Add seats" open={action === 'Add seats'} closeDisabled={pending} onClose={() => setAction(null)}>
        <Form pending={pending} onSubmit={addSeats}>
          <p>Current available seats: {event.availableSeats}</p>
          <Input label="Additional seats" name="seats" type="number" min={1} step={1} required />
          {error && <ErrorMessage error={error} variant="inline" />}
          <Button type="submit" loading={pending}>Add seats</Button>
        </Form>
      </Dialog>
    </div>
  )
}
