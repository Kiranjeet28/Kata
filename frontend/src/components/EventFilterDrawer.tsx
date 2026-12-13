import { eventCategoryOptions } from '../config/app'
import { emptyEventFilters } from '../utils/eventFilters'
import type { EventFilters } from '../utils/eventFilters'
import { Button, Input, Select } from './ui'

export function EventFilterDrawer({ id, open, filters, count, onChange }: {
  id: string; open: boolean; filters: EventFilters; count: number; onChange(filters: EventFilters): void
}) {
  function update(key: keyof EventFilters, value: string) {
    onChange({ ...filters, [key]: value })
  }

  return (
    <div id={id} hidden={!open}>
      <div role="search" aria-label="Filter upcoming events" className="filter-drawer">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3>Search &amp; filter</h3>
          <Button size="sm" variant="ghost" disabled={!count} onClick={() => onChange(emptyEventFilters)}>Reset filters</Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-3"><Input label="Search events" type="search" placeholder="Search by name, venue, or event code" value={filters.query} onChange={(event) => update('query', event.target.value)} /></div>
          <Select label="Category" options={[{ value: '', label: 'All' }, ...eventCategoryOptions]} value={filters.category} onChange={(event) => update('category', event.target.value)} />
          <Input label="From Date" type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => update('from', event.target.value)} />
          <Input label="To Date" type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => update('to', event.target.value)} />
          <Input label="Min Price" type="number" min={0} step="any" value={filters.min} onChange={(event) => update('min', event.target.value)} />
          <Input label="Max Price" type="number" min={0} step="any" value={filters.max} onChange={(event) => update('max', event.target.value)} />
        </div>
      </div>
    </div>
  )
}
