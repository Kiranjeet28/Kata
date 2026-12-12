import type { ReactNode } from 'react'
import type { Event } from '../types/api'
import { formatPrice } from '../utils/format'
import { Card } from './ui'

export function EventCard({ event, children }: { event: Event; children?: ReactNode }) {
  return (
    <Card title={event.name} subtitle={event.category}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-caption">
        <dt className="font-medium">Venue</dt>
        <dd>{event.venue}</dd>
        <dt className="font-medium">Date</dt>
        <dd><time dateTime={event.date}>{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></dd>
        <dt className="font-medium">Price</dt>
        <dd>{formatPrice(event.price)}</dd>
      </dl>
      {children && <div className="mt-auto border-t border-border pt-4">{children}</div>}
    </Card>
  )
}
