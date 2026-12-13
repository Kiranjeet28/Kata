import { useState } from 'react'
import type { FormEvent } from 'react'
import { eventCategoryOptions } from '../config/app'
import { eventCategories } from '../types/api'
import type { EventQuery } from '../types/api'
import { Button, ErrorMessage, Form, Input, Select } from './ui'

const sortOptions = [
  { label: 'Date', value: 'date' },
  { label: 'Name', value: 'name' },
  { label: 'Price', value: 'price' },
]

export function EventSearchForm({ onSearch }: { onSearch(query: EventQuery): void }) {
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const sort = form.get('sortBy')
    const startDate = String(form.get('startDate') ?? '') || undefined
    const endDate = String(form.get('endDate') ?? '') || undefined
    if (startDate && endDate && startDate > endDate) {
      setError('End date must not be before start date.')
      return
    }
    setError('')
    onSearch({
      name: String(form.get('name')).trim() || undefined,
      venue: String(form.get('venue')).trim() || undefined,
      category: eventCategories.find((value) => value === form.get('category')),
      startDate,
      endDate,
      sortBy: sort === 'date' || sort === 'name' || sort === 'price' ? sort : undefined,
    })
  }

  return (
    <Form role="search" onSubmit={submit} onReset={() => { setError(''); onSearch({}) }} className="min-w-0 items-end rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
      <Input label="Event name" type="search" name="name" />
      <Input label="Venue" type="search" name="venue" />
      <Select label="Category" name="category" options={eventCategoryOptions} placeholder="All categories" />
      <Select label="Sort by" name="sortBy" placeholder="Default order" options={sortOptions} />
      <Input label="Start date" name="startDate" type="date" />
      <Input label="End date" name="endDate" type="date" />
      {error && <ErrorMessage error={error} variant="inline" />}
      <Button type="submit">Search events</Button>
      <Button type="reset" variant="outline">Clear filters</Button>
    </Form>
  )
}
