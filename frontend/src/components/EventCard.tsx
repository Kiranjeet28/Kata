import type { ReactNode } from 'react'
import type { Event } from '../types/api'
import { formatPrice } from '../utils/format'

export function EventCard({ event, children }: { event: Event; children?: ReactNode }) {
  return (
    <article className="flex h-full flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-sm text-slate-600">{event.category}</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">{event.name}</h2>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="font-medium">Venue</dt>
        <dd>{event.venue}</dd>
        <dt className="font-medium">Date</dt>
        <dd>
          <time dateTime={event.date}>{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
        </dd>
        <dt className="font-medium">Price</dt>
        <dd>{formatPrice(event.price)}</dd>
      </dl>
      {children && <div className="mt-auto border-t border-slate-100 pt-4">{children}</div>}
    </article>
  )
}
