import { memo } from 'react'
import type { AuthStatus, Event } from '../types/api'
import { BookTicketsForm } from './BookTicketsForm'
import { EventCard } from './EventCard'
import { TicketButton } from './TicketButton'

export const CatalogEvent = memo(function CatalogEvent({ event, authStatus, now, onBooked }: {
  event: Event
  authStatus: AuthStatus
  now: number
  onBooked(): void
}) {
  return (
    <li className="min-w-0">
      <EventCard event={event} showEventCode>
        {authStatus === 'authenticated' && <BookTicketsForm event={event} now={now} onBooked={onBooked} />}
        {authStatus === 'unauthenticated' && <TicketButton price={event.price} guest unavailable={Date.parse(event.date) <= now ? 'Event Started' : event.availableSeats <= 0 ? 'Sold Out' : undefined} />}
      </EventCard>
    </li>
  )
})
