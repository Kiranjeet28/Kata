import { useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { Event, EventCategory } from '../types/api'
import { formatPrice } from '../utils/format'
import { Card } from './ui'

const categoryImages: Record<EventCategory, string> = {
  concert: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1000&q=80',
  conference: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1000&q=80',
  sports: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1000&q=80',
  theatre: 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1000&q=80',
}

function tiltPhoto(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const cover = event.currentTarget
  const { left, top, width, height } = cover.getBoundingClientRect()
  if (!width || !height) return

  const x = (event.clientX - left) / width - 0.5
  const y = (event.clientY - top) / height - 0.5
  cover.style.setProperty('--photo-tilt', `perspective(600px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg) scale(1.1)`)
}

function resetPhoto(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty('--photo-tilt')
}

export function EventCard({ event, children, showEventCode = false }: { event: Event; children?: ReactNode; showEventCode?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false)
  const stockLabel = event.availableSeats <= 0 ? 'Sold out' : event.availableSeats <= 10 ? 'Few seats left' : ''
  const seatLevel = event.availableSeats <= 0 ? 'sold-out' : event.availableSeats <= 10 ? 'critical' : event.availableSeats <= 50 ? 'low' : 'available'
  const [copyStatus, setCopyStatus] = useState('')

  async function copyEventCode() {
    try {
      await navigator.clipboard.writeText(event.eventCode)
      setCopyStatus('Event code copied.')
    } catch {
      setCopyStatus('Could not copy the event code.')
    }
  }

  return (
    <Card className="event-card">
      <div className="event-cover" data-category={event.category} onPointerMove={tiltPhoto} onPointerLeave={resetPhoto} onPointerCancel={resetPhoto}>
        <div className="event-cover-photo">
          <img
            src={imageFailed ? `${import.meta.env.BASE_URL}event-photography.png` : categoryImages[event.category]}
            alt=""
            loading="lazy"
            decoding="async"
            data-fallback={imageFailed || undefined}
            onError={() => setImageFailed(true)}
          />
        </div>
        <span className="category-pill">{event.category}</span>
        {stockLabel && <span className="event-stock" data-sold-out={event.availableSeats <= 0 || undefined}>{stockLabel}</span>}
      </div>
      <div className="event-body">
        {showEventCode && <p className="event-code"><span className="event-code-label">Event code</span><span className="event-code-value" title={event.eventCode}>{event.eventCode}</span><button type="button" className="event-code-copy" aria-label="Copy event code" title="Copy event code" onClick={() => { void copyEventCode() }}><i className={`fa-regular ${copyStatus === 'Event code copied.' ? 'fa-circle-check' : 'fa-copy'}`} aria-hidden="true" /></button><span className="sr-only" aria-live="polite">{copyStatus}</span></p>}
        <h3>{event.name}</h3>
        <div className="event-details">
          <dl className="event-location">
            <dt className="sr-only">Venue</dt>
            <dd><i className="fa-solid fa-location-dot detail-icon" aria-hidden="true" />{event.venue}</dd>
            <dt className="sr-only">Date</dt>
            <dd><i className="fa-solid fa-calendar-days detail-icon" aria-hidden="true" /><time dateTime={event.date}>{new Date(event.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></dd>
          </dl>
          <dl className="event-inventory">
            <dt className="sr-only">Available seats</dt><dd className="seat-count" data-stock={seatLevel} aria-label={event.availableSeats === 0 ? 'Sold out' : `${event.availableSeats} ${event.availableSeats === 1 ? 'seat' : 'seats'} left`}><span aria-hidden="true" /><span>{event.availableSeats === 0 ? 'Sold out' : `${event.availableSeats} ${event.availableSeats === 1 ? 'seat' : 'seats'} left`}</span></dd>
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
