import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Event, EventCategory } from '../types/api'
import { formatPrice } from '../utils/format'
import { Card } from './ui'

const categoryImages: Record<EventCategory, string> = {
  concert: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1000&q=80',
  conference: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1000&q=80',
  sports: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1000&q=80',
  theatre: 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1000&q=80',
}

export function EventCard({ event, children, showEventCode = false }: { event: Event; children?: ReactNode; showEventCode?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false)
  const stockLabel = event.availableSeats <= 0 ? 'Sold out' : event.availableSeats < 10 ? 'Few seats left' : ''

  return (
    <Card className="event-card">
      <div className="event-cover" data-category={event.category}>
        <img
          src={imageFailed ? `${import.meta.env.BASE_URL}event-photography.png` : categoryImages[event.category]}
          alt=""
          loading="lazy"
          decoding="async"
          data-fallback={imageFailed || undefined}
          onError={() => setImageFailed(true)}
        />
        <span className="category-pill">{event.category}</span>
        {stockLabel && <span className="event-stock" data-sold-out={event.availableSeats <= 0 || undefined}>{stockLabel}</span>}
      </div>
      <div className="event-body">
        {showEventCode && <p className="event-code">Event code <span>{event.eventCode}</span></p>}
        <h3>{event.name}</h3>
        <div className="event-details">
          <dl className="event-location">
            <dt className="sr-only">Venue</dt>
            <dd><i className="fa-solid fa-location-dot detail-icon" aria-hidden="true" />{event.venue}</dd>
            <dt className="sr-only">Date</dt>
            <dd><i className="fa-solid fa-calendar-days detail-icon" aria-hidden="true" /><time dateTime={event.date}>{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></dd>
          </dl>
          <dl className="event-inventory">
            <dt className="sr-only">Available seats</dt><dd className="seat-count" aria-label={`${event.availableSeats} ${event.availableSeats === 1 ? 'seat' : 'seats'} left`}><span aria-hidden="true" /><span>{event.availableSeats} {event.availableSeats === 1 ? 'seat' : 'seats'} left</span></dd>
          </dl>
        </div>
      </div>
      <div className="event-card-footer">
        <p className="event-price">{formatPrice(event.price)} <span>per ticket</span></p>
        {children}
      </div>
    </Card>
  )
}
