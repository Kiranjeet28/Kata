import { http, HttpResponse } from 'msw'
import { eventCategories } from '../../src/types/api'
import type { Booking, BookingHold, CreateBookingInput, CreateEventInput, Event, LoginInput, User } from '../../src/types/api'
import { adminUser, makeBooking, makeEvent, makeUser, regularUser, testApiUrl, testPassword, tokenFor } from '../fixtures'

type Options = { baseUrl?: string; events?: Event[]; bookings?: Booking[] }

function failure(status: number, error: string) {
  return HttpResponse.json({ error }, { status })
}

function filterEvents(events: Event[], query: URLSearchParams) {
  const name = query.get('name')?.toLowerCase()
  const venue = query.get('venue')
  const category = query.get('category')
  const date = query.get('date')
  const min = query.has('minPrice') ? Number(query.get('minPrice')) : -Infinity
  const max = query.has('maxPrice') ? Number(query.get('maxPrice')) : Infinity
  const sortBy = query.get('sortBy') ?? 'date'
  const order = query.get('sortOrder') === 'desc' ? -1 : 1
  if ((category && !eventCategories.some((item) => item === category)) || min > max) {
    return failure(400, 'Invalid event query parameters')
  }
  const now = Date.now()
  const matching = events.filter((event) =>
    Date.parse(event.date) > now &&
    (!name || event.name.toLowerCase().includes(name)) &&
    (!venue || event.venue === venue) &&
    (!category || event.category === category) &&
    (!date || event.date.slice(0, 10) === date) &&
    event.price >= min && event.price <= max,
  )
  matching.sort((first, second) => order * (sortBy === 'price'
    ? first.price - second.price
    : sortBy === 'name' ? first.name.localeCompare(second.name) : first.date.localeCompare(second.date)))

  if (!query.has('page') && !query.has('limit')) return HttpResponse.json({ events: matching })
  const page = Number(query.get('page') ?? 1)
  const limit = Number(query.get('limit') ?? 20)
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return failure(400, 'Invalid pagination')
  }
  return HttpResponse.json({
    events: matching.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total: matching.length, totalPages: Math.ceil(matching.length / limit) },
  })
}

export function makeApiHandlers({ baseUrl = testApiUrl, events = [makeEvent()], bookings = [] }: Options = {}) {
  const catalog = new Map(events.map((event) => [event.id, { ...event }]))
  const myBookings = new Map(bookings.map((booking) => [booking.id, { ...booking }]))
  const users = [regularUser, adminUser]
  const registered = new Set(users.map((user) => user.email))
  const holds = new Map<string, BookingHold>()
  const retries = new Map<string, Booking>()
  let sequence = 0

  function currentUser(request: Request) {
    return users.find((user) => request.headers.get('Authorization') === 'Bearer ' + tokenFor(user))
  }

  function adminError(request: Request) {
    const user = currentUser(request)
    if (!user) return failure(401, 'Authentication required')
    return user.role === 'ADMIN' ? null : failure(403, 'Admin access required')
  }

  function reserve(input: CreateBookingInput) {
    const now = Date.now()
    const event = catalog.get(input.eventId)
    if (!Number.isSafeInteger(input.quantity) || input.quantity < 1) return failure(400, 'Invalid quantity')
    if (!event || Date.parse(event.date) <= now) return failure(400, 'Event is unavailable')
    let reserved = 0
    for (const hold of holds.values()) {
      if (hold.event_id === event.id && Date.parse(hold.expires_at) > now) reserved += hold.quantity
    }
    if (input.quantity > event.availableSeats - reserved) return failure(400, 'Insufficient seats')
    return event
  }

  function recordBooking(user: User, event: Event, quantity: number) {
    const booking = makeBooking({
      id: 'mock-booking-' + ++sequence,
      user_id: user.id,
      event_id: event.id,
      quantity,
      total_price: event.price * quantity,
    })
    catalog.set(event.id, { ...event, availableSeats: event.availableSeats - quantity })
    myBookings.set(booking.id, booking)
    return booking
  }

  function book(user: User, input: CreateBookingInput, key?: string | null) {
    const scopedKey = key ? user.id + ':' + key : ''
    const existing = scopedKey ? retries.get(scopedKey) : undefined
    if (existing) return HttpResponse.json({ booking: myBookings.get(existing.id) ?? existing }, { status: 201 })
    const event = reserve(input)
    if (event instanceof Response) return event
    const booking = recordBooking(user, event, input.quantity)
    if (scopedKey) retries.set(scopedKey, booking)
    return HttpResponse.json({ booking }, { status: 201 })
  }

  function activeHold(id: string, user: User) {
    const hold = holds.get(id)
    if (!hold || hold.user_id !== user.id) return undefined
    if (Date.parse(hold.expires_at) > Date.now()) return hold
    holds.delete(hold.id)
  }

  return [
    http.post<never, LoginInput>(baseUrl + '/auth/register', async ({ request }) => {
      const input = await request.json()
      if (!input.email || typeof input.password !== 'string' || input.password.length < 8) {
        return failure(400, 'Invalid registration')
      }
      if (registered.has(input.email)) return failure(400, 'Email already registered')
      registered.add(input.email)
      const user = { ...makeUser('USER', 'registered-' + ++sequence), email: input.email }
      return HttpResponse.json({ user }, { status: 201 })
    }),
    http.post<never, LoginInput>(baseUrl + '/auth/login', async ({ request }) => {
      const { email, password } = await request.json()
      const user = users.find((candidate) => candidate.email === email && password === testPassword)
      return user ? HttpResponse.json({ user, accessToken: tokenFor(user) }) : failure(401, 'Invalid credentials')
    }),
    http.get(baseUrl + '/auth/user', ({ request }) => {
      const user = currentUser(request)
      return user ? HttpResponse.json({ user }) : failure(401, 'Authentication required')
    }),
    http.get(baseUrl + '/auth/admin', ({ request }) => adminError(request) ?? HttpResponse.json({ user: currentUser(request) })),
    http.get(baseUrl + '/events', ({ request }) => filterEvents([...catalog.values()], new URL(request.url).searchParams)),
    http.get(baseUrl + '/events/search', ({ request }) => currentUser(request)
      ? filterEvents([...catalog.values()], new URL(request.url).searchParams)
      : failure(401, 'Authentication required')),
    http.post<never, CreateEventInput>(baseUrl + '/events', async ({ request }) => {
      const denied = adminError(request)
      if (denied) return denied
      const { name, venue, category, date, price, availableSeats } = await request.json()
      if (!name?.trim() || !venue?.trim() || !eventCategories.includes(category) || !Number.isFinite(Date.parse(date)) ||
          !Number.isFinite(price) || price < 0 || !Number.isSafeInteger(availableSeats) || availableSeats < 0) {
        return failure(400, 'Invalid event')
      }
      const id = ++sequence
      const event = makeEvent({ id: 'mock-event-' + id, eventCode: 'MOCK-' + id, name, venue, category, date, price, availableSeats })
      catalog.set(event.id, event)
      return HttpResponse.json({ event }, { status: 201 })
    }),
    http.put<{ id: string }, Partial<CreateEventInput>>(baseUrl + '/events/:id', async ({ request, params }) => {
      const denied = adminError(request)
      if (denied) return denied
      const existing = catalog.get(params.id)
      if (!existing) return failure(404, 'Event not found')
      const event = { ...existing, ...await request.json(), id: existing.id }
      catalog.set(event.id, event)
      return HttpResponse.json({ event })
    }),
    http.delete<{ id: string }>(baseUrl + '/events/:id', ({ request, params }) => {
      const denied = adminError(request)
      if (denied) return denied
      if (!catalog.delete(params.id)) return failure(404, 'Event not found')
      return new HttpResponse(null, { status: 204 })
    }),
    http.post<{ id: string }, { seats: number }>(baseUrl + '/events/:id/add-seats', async ({ request, params }) => {
      const denied = adminError(request)
      if (denied) return denied
      const existing = catalog.get(params.id)
      if (!existing) return failure(404, 'Event not found')
      const body = await request.json()
      if (!Number.isSafeInteger(body.seats) || body.seats < 1) return failure(400, 'Invalid seat quantity')
      const event = { ...existing, availableSeats: existing.availableSeats + body.seats }
      catalog.set(event.id, event)
      return HttpResponse.json({ event })
    }),
    http.post<{ id: string }, { tickets: number }>(baseUrl + '/events/:id/book', async ({ request, params }) => {
      const user = currentUser(request)
      if (!user) return failure(401, 'Authentication required')
      const { tickets } = await request.json()
      return book(user, { eventId: params.id, quantity: tickets }, request.headers.get('Idempotency-Key'))
    }),
    http.post<never, CreateBookingInput>(baseUrl + '/bookings', async ({ request }) => {
      const user = currentUser(request)
      return user ? book(user, await request.json(), request.headers.get('Idempotency-Key')) : failure(401, 'Authentication required')
    }),
    http.get(baseUrl + '/bookings/me', ({ request }) => {
      const user = currentUser(request)
      if (!user) return failure(401, 'Authentication required')
      return HttpResponse.json({ bookings: [...myBookings.values()].filter((booking) => booking.user_id === user.id) })
    }),
    http.post<{ id: string }>(baseUrl + '/bookings/:id/cancel', ({ request, params }) => {
      const user = currentUser(request)
      if (!user) return failure(401, 'Authentication required')
      const original = myBookings.get(params.id)
      if (!original) return failure(404, 'Booking not found')
      if (original.user_id !== user.id) return failure(403, 'Cannot cancel another user booking')
      if (original.status === 'cancelled') return failure(409, 'Booking already cancelled')
      const event = catalog.get(original.event_id)
      if (!event) return failure(404, 'Event not found')
      if (Date.parse(event.date) <= Date.now()) return failure(400, 'Cannot cancel a booking after the event has started')
      const booking = makeBooking({ ...original, status: 'cancelled' })
      myBookings.set(booking.id, booking)
      catalog.set(event.id, { ...event, availableSeats: event.availableSeats + booking.quantity })
      return HttpResponse.json({ booking })
    }),
    http.post<never, CreateBookingInput>(baseUrl + '/bookings/holds', async ({ request }) => {
      const user = currentUser(request)
      if (!user) return failure(401, 'Authentication required')
      const input = await request.json()
      const event = reserve(input)
      if (event instanceof Response) return event
      const hold: BookingHold = {
        id: 'mock-hold-' + ++sequence,
        user_id: user.id,
        event_id: event.id,
        quantity: input.quantity,
        expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
        status: 'held',
      }
      holds.set(hold.id, hold)
      return HttpResponse.json({ hold }, { status: 201 })
    }),
    http.post<{ id: string }>(baseUrl + '/bookings/holds/:id/confirm', ({ request, params }) => {
      const user = currentUser(request)
      if (!user) return failure(401, 'Authentication required')
      const hold = activeHold(params.id, user)
      const event = hold && catalog.get(hold.event_id)
      if (!hold || !event) return failure(400, 'Hold is inactive')
      if (Date.parse(event.date) <= Date.now() || event.availableSeats < hold.quantity) return failure(400, 'Event is unavailable')
      holds.delete(hold.id)
      return HttpResponse.json({ booking: recordBooking(user, event, hold.quantity) }, { status: 201 })
    }),
    http.delete<{ id: string }>(baseUrl + '/bookings/holds/:id', ({ request, params }) => {
      const user = currentUser(request)
      if (!user) return failure(401, 'Authentication required')
      const hold = activeHold(params.id, user)
      if (!hold) return failure(400, 'Hold is inactive')
      holds.delete(hold.id)
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}
