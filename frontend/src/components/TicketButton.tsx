import { routes } from '../config/app'
import { RouteLink } from '../routes/RouteLink'
import { formatPrice } from '../utils/format'

export function TicketButton({ price, unavailable, guest, onBook }: {
  price: number; unavailable?: string; guest?: boolean; onBook?(): void
}) {
  const title = unavailable ?? (guest ? 'Log in to book' : 'Book tickets')
  const content = (
    <>
      <span className="ticket-label"><i className="fa-solid fa-ticket ticket-icon" aria-hidden="true" />{title}</span>
      <span className="ticket-stub" aria-hidden="true">
        <span className="ticket-stub-inner"><span className="ticket-arrow">↗</span><span className="ticket-price">{formatPrice(price)}</span></span>
      </span>
    </>
  )

  if (guest && !unavailable) return <RouteLink to={routes.login} className="ticket-button">{content}</RouteLink>
  return <button type="button" className="ticket-button" aria-haspopup={unavailable ? undefined : 'dialog'} disabled={!!unavailable} onClick={onBook}>{content}</button>
}
