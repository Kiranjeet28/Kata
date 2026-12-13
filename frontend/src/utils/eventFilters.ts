import type { Event } from '../types/api'

export const emptyEventFilters = { query: '', category: '', from: '', to: '', min: '', max: '' }
export type EventFilters = typeof emptyEventFilters

export function matchesEvent(event: Event, filters: EventFilters) {
  const query = filters.query.trim().toLowerCase()
  const from = filters.from ? new Date(`${filters.from}T00:00:00`) : null
  const to = filters.to ? new Date(`${filters.to}T00:00:00`) : null
  if (to) to.setDate(to.getDate() + 1)
  const date = Date.parse(event.date)
  return (!query || [event.name, event.venue, event.eventCode].some((value) => value.toLowerCase().includes(query))) &&
    (!filters.category || event.category === filters.category) &&
    (!from || date >= from.getTime()) && (!to || date < to.getTime()) &&
    (!filters.min || event.price >= Number(filters.min)) && (!filters.max || event.price <= Number(filters.max))
}
