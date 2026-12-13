import type { ReactNode } from 'react'
import type { Event } from '../types/api'
import { formatPrice } from '../utils/format'
import { Card } from './ui'

export function EventCard({ event, children }: { event: Event; children?: ReactNode }) {
  return (
    <Card className="event-card">
      <div className="event-cover" data-category={event.category}>
        <img src={`${import.meta.env.BASE_URL}event-photography.png`} alt="" loading="lazy" decoding="async" />
        <span className="category-pill">{event.category}</span>
      </div>
      <div className="event-body">
        <div>
          <p className="event-code">{event.eventCode}</p>
          <h3>{event.name}</h3>
        </div>
        <div className="event-details">
          <dl className="event-location">
            <dt className="sr-only">Venue</dt>
            <dd><span className="detail-icon location-icon" aria-hidden="true" />{event.venue}</dd>
            <dt className="sr-only">Date</dt>
            <dd><span className="detail-icon calendar-icon" aria-hidden="true" /><time dateTime={event.date}>{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></dd>
          </dl>
          <dl className="event-inventory">
            <div><dt className="sr-only">Available seats</dt><dd className="seat-count"><span aria-hidden="true" />{event.availableSeats} {event.availableSeats === 1 ? 'seat' : 'seats'} left</dd></div>
            <div className="text-right"><dt className="sr-only">Price</dt><dd className="event-price">{formatPrice(event.price)} <span>/ ticket</span></dd></div>
          </dl>
        </div>
        {children}
      </div>
    </Card>
  )
}
