import type { Event } from '../types/api'

export const emptyEventFilters = { query: '', category: '', from: '', to: '', min: '', max: '' }
export type EventFilters = typeof emptyEventFilters

export function createEventFilter(filters: EventFilters) {
  const query = filters.query.trim().toLowerCase()
  const from = filters.from ? new Date(`${filters.from}T00:00:00`) : null
  const to = filters.to ? new Date(`${filters.to}T00:00:00`) : null
  if (to) to.setDate(to.getDate() + 1)
  const minimumPrice = filters.min ? Number(filters.min) : -Infinity
  const maximumPrice = filters.max ? Number(filters.max) : Infinity
  const start = from?.getTime() ?? -Infinity
  const end = to?.getTime() ?? Infinity

  return (event: Event) => {
    const date = Date.parse(event.date)
    return (!query || [event.name, event.venue, event.eventCode].some((value) => value.toLowerCase().includes(query))) &&
      (!filters.category || event.category === filters.category) &&
      date >= start && date < end && event.price >= minimumPrice && event.price <= maximumPrice
  }
}
