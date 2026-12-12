import type { FormEvent } from 'react'
import type { EventQuery } from '../types/api'
import { Button, Input } from './ui'

export function EventSearchForm({ onSearch }: { onSearch(query: EventQuery): void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onSearch({
      name: String(form.get('name')).trim() || undefined,
      venue: String(form.get('venue')).trim() || undefined,
      category: String(form.get('category')).trim() || undefined,
    })
  }

  return (
    <form role="search" onSubmit={submit} className="grid min-w-0 items-end gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
      <Input label="Event name" type="search" name="name" />
      <Input label="Venue" type="search" name="venue" />
      <Input label="Category" type="search" name="category" />
      <Button type="submit">Search events</Button>
    </form>
  )
}
