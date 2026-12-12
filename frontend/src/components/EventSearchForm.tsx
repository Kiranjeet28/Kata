import type { FormEvent } from 'react'
import type { EventQuery } from '../types/api'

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
    <form role="search" onSubmit={submit} className="grid items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_1fr_1fr_auto]">
      <label className="grid gap-1 text-sm font-medium">Event name<input className="field" type="search" name="name" /></label>
      <label className="grid gap-1 text-sm font-medium">Venue<input className="field" type="search" name="venue" /></label>
      <label className="grid gap-1 text-sm font-medium">Category<input className="field" type="search" name="category" /></label>
      <button type="submit" className="button">Search events</button>
    </form>
  )
}
