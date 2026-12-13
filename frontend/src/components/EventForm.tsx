import { useState } from 'react'
import type { FormEvent } from 'react'
import { eventCategoryOptions } from '../config/app'
import { eventCategories } from '../types/api'
import type { CreateEventInput, Event } from '../types/api'
import { Button, ErrorMessage, Form, Input, Select } from './ui'

export function EventForm({ event, pending, error, submitLabel, onSubmit }: {
  event?: Event
  pending: boolean
  error: string
  submitLabel: string
  onSubmit(input: CreateEventInput): void
}) {
  const [invalid, setInvalid] = useState(false)
  const originalDate = event ? new Date(event.date) : undefined
  const localDate = originalDate && Number.isFinite(originalDate.getTime())
    ? new Date(originalDate.getTime() - originalDate.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
    : undefined

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (pending) return
    const form = new FormData(formEvent.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const venue = String(form.get('venue') ?? '').trim()
    const category = eventCategories.find((value) => value === form.get('category'))
    const enteredDate = String(form.get('date') ?? '')
    const date = new Date(enteredDate)
    const priceText = String(form.get('price') ?? '')
    const price = Number(priceText)
    const seatText = String(form.get('availableSeats') ?? '')
    const availableSeats = event?.availableSeats ?? Number(seatText)
    if (!name || !venue || !category || !Number.isFinite(date.getTime()) ||
        !priceText || !Number.isFinite(price) || price < 0 ||
        (!event && !seatText) || !Number.isSafeInteger(availableSeats) || availableSeats < 0) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    onSubmit({ name, venue, category, date: event && enteredDate === localDate ? event.date : date.toISOString(), price, availableSeats })
  }

  const message = invalid ? 'Enter the event details, a valid price, and a whole number of available seats.' : error

  return (
    <Form pending={pending} onSubmit={submit}>
      <Input label="Event name" name="name" defaultValue={event?.name} required />
      {event && <Input label="Event code" value={event.eventCode} readOnly />}
      <Input label="Venue" name="venue" defaultValue={event?.venue} required />
      <Select label="Category" name="category" options={eventCategoryOptions} placeholder="Choose a category" defaultValue={event?.category} required />
      <Input label="Date and time" name="date" type="datetime-local" defaultValue={localDate} required />
      <Input label="Price" name="price" type="number" min={0} step="any" defaultValue={event?.price} required />
      {!event && <Input label="Available seats" name="availableSeats" type="number" min={0} step={1} required />}
      {message && <ErrorMessage error={message} variant="inline" />}
      <Button type="submit" loading={pending}>{submitLabel}</Button>
    </Form>
  )
}
