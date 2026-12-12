import { AxiosError } from 'axios'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { apiBaseUrl, storageKeys } from '../../src/config/app'
import * as auth from '../../src/services/auth'
import * as bookings from '../../src/services/bookings'
import { api } from '../../src/services/client'
import { listEvents, searchEvents } from '../../src/services/events'
import type { Booking, BookingHold, CreateEventInput, Event, User } from '../../src/types/api'
import { adminUser, credentials, makeBooking, regularUser, testApiUrl, tokenFor } from '../fixtures'
import { server } from '../mocks/server'

const event = {
  id: 'event-1',
  eventCode: 'KATA-1',
  name: 'Late Night Jazz',
  venue: 'Riverside Hall',
  category: 'concert',
  date: '2099-07-14T19:00:00.000Z',
  price: 45,
  availableSeats: 20,
} as const

const draft = {
  name: event.name,
  venue: event.venue,
  category: event.category,
  date: event.date,
  price: event.price,
  availableSeats: event.availableSeats,
}
const hold = {
  id: 'hold-id',
  user_id: regularUser.id,
  event_id: event.id,
  quantity: 2,
  expires_at: '2099-07-14T18:00:00.000Z',
  status: 'held',
} as const

const modules = import.meta.glob('../../src/services/*.ts')

function signIn(user = regularUser) {
  const token = tokenFor(user)
  localStorage.setItem(storageKeys.accessToken, token)
  return token
}

function checkBearer(request: Request, user = regularUser) {
  expect(request.headers.get('Authorization')).toBe('Bearer ' + tokenFor(user))
}

async function adminService() {
  const load = modules['../../src/services/admin.ts']
  expect(load, 'Expected an admin service for the real admin routes').toBeTypeOf('function')
  return await load() as {
    getAdminUser(): Promise<User>
    createEvent(input: CreateEventInput): Promise<Event>
    updateEvent(id: string, change: Partial<CreateEventInput>): Promise<Event>
    deleteEvent(id: string): Promise<void>
    addEventSeats(id: string, seats: number): Promise<Event>
  }
}

const bookingExtensions = bookings as typeof bookings & {
  bookEventTickets(eventId: string, tickets: number, key?: string): Promise<Booking>
  createHold(input: { eventId: string; quantity: number }): Promise<BookingHold>
  confirmHold(id: string): Promise<Booking>
  cancelHold(id: string): Promise<void>
}

describe('public and bearer-authenticated API requests', () => {
  it('uses the configured base URL and keeps all public routes free of bearer headers', async () => {
    const token = signIn()
    expect(apiBaseUrl).toBe(testApiUrl)
    expect(api.defaults.baseURL).toBe(testApiUrl)
    const list = vi.fn(({ request }: { request: Request }) => {
      expect(request.headers.has('Authorization')).toBe(false)
      expect(Object.fromEntries(new URL(request.url).searchParams)).toEqual({
        name: 'Jazz', venue: event.venue, category: 'concert', date: '2099-07-14',
        minPrice: '0', maxPrice: '100', page: '2', limit: '10', sortBy: 'price', sortOrder: 'desc',
      })
      return HttpResponse.json({
        events: [event], pagination: { page: 2, limit: 10, total: 11, totalPages: 2 },
      })
    })
    const login = vi.fn(async ({ request }: { request: Request }) => {
      expect(request.headers.has('Authorization')).toBe(false)
      expect(request.headers.get('Content-Type')).toContain('application/json')
      expect(await request.json()).toEqual(credentials(regularUser))
      return HttpResponse.json({ user: regularUser, accessToken: token })
    })
    const register = vi.fn(async ({ request }: { request: Request }) => {
      expect(request.headers.has('Authorization')).toBe(false)
      expect(await request.json()).toEqual({ email: 'new@example.test', password: 'new-test-password' })
      return HttpResponse.json({ user: regularUser }, { status: 201 })
    })
    server.use(http.get(testApiUrl + '/events', list), http.post(testApiUrl + '/auth/login', login), http.post(testApiUrl + '/auth/register', register))

    await expect(listEvents({
      name: 'Jazz', venue: event.venue, category: 'concert', date: '2099-07-14',
      minPrice: 0, maxPrice: 100, page: 2, limit: 10, sortBy: 'price', sortOrder: 'desc',
    }, true)).resolves.toMatchObject({ events: [event], pagination: { page: 2 } })
    await expect(auth.login(credentials(regularUser))).resolves.toEqual({ user: regularUser, accessToken: token })
    await expect(auth.register({ email: 'new@example.test', password: 'new-test-password' })).resolves.toEqual(regularUser)
    expect(list).toHaveBeenCalledOnce()
    expect(login).toHaveBeenCalledOnce()
    expect(register).toHaveBeenCalledOnce()
  })

  it('uses the protected search endpoint and omits undefined filters', async () => {
    signIn()
    const search = vi.fn(({ request }: { request: Request }) => {
      checkBearer(request)
      expect(Object.fromEntries(new URL(request.url).searchParams)).toEqual({ name: 'Jazz' })
      return HttpResponse.json({ events: [event] })
    })
    server.use(http.get(testApiUrl + '/events/search', search))
    await expect(searchEvents({ name: 'Jazz', venue: undefined }, true)).resolves.toEqual({ events: [event] })
    expect(search).toHaveBeenCalledOnce()
  })

  it('clears an invalid stored token before making a protected request', async () => {
    const [, claims] = tokenFor(regularUser).split('.')
    localStorage.setItem(storageKeys.accessToken, 'broken.' + claims)
    const handler = vi.fn(({ request }: { request: Request }) => {
      expect(request.headers.has('Authorization')).toBe(false)
      return HttpResponse.json({ error: 'Authentication required' }, { status: 401 })
    })
    server.use(http.get(testApiUrl + '/auth/user', handler))

    await expect(auth.getCurrentUser()).rejects.toMatchObject({ status: 401, kind: 'unauthorized' })
    expect(localStorage.getItem(storageKeys.accessToken)).toBeNull()
    expect(handler).toHaveBeenCalledOnce()
  })

  it('clears an expired JWT and handles the resulting 401 without a retry', async () => {
    const claims = btoa(JSON.stringify({ sub: regularUser.id, exp: 1 })).replace(/=+$/, '')
    localStorage.setItem(storageKeys.accessToken, 'fixture.' + claims + '.signature')
    const handler = vi.fn(({ request }: { request: Request }) => {
      expect(request.headers.has('Authorization')).toBe(false)
      return HttpResponse.json({ error: 'Authentication required' }, { status: 401 })
    })
    server.use(http.get(testApiUrl + '/auth/user', handler))

    await expect(auth.getCurrentUser()).rejects.toMatchObject({ status: 401, kind: 'unauthorized' })
    expect(handler).toHaveBeenCalledOnce()
    expect(localStorage.getItem(storageKeys.accessToken)).toBeNull()
  })

  it('preserves a newer login when an older request returns 401', async () => {
    signIn()
    let rejectOld!: () => void
    const old = new Promise<void>((resolve) => { rejectOld = resolve })
    let markStarted!: () => void
    const started = new Promise<void>((resolve) => { markStarted = resolve })
    server.use(http.get(testApiUrl + '/auth/user', async ({ request }) => {
      checkBearer(request)
      markStarted()
      await old
      return HttpResponse.json({ error: 'Invalid or expired token' }, { status: 401 })
    }))

    const pending = auth.getCurrentUser()
    const observed = expect(pending).rejects.toMatchObject({ kind: 'unauthorized' })
    await started
    const current = signIn(adminUser)
    rejectOld()
    await observed
    expect(localStorage.getItem(storageKeys.accessToken)).toBe(current)
  })

  it('clears the session and its private booking cache on local logout', async () => {
    const service = auth as typeof auth & { logout(): void }
    expect(service.logout).toBeTypeOf('function')
    signIn()
    const handler = vi.fn(({ request }: { request: Request }) => {
      checkBearer(request)
      return HttpResponse.json({ bookings: [makeBooking()] })
    })
    server.use(http.get(testApiUrl + '/bookings/me', handler))

    await expect(bookings.listBookings()).resolves.toHaveLength(1)
    service.logout()
    expect(localStorage.getItem(storageKeys.accessToken)).toBeNull()
    signIn()
    await expect(bookings.listBookings()).resolves.toHaveLength(1)
    expect(handler).toHaveBeenCalledTimes(2)
  })
})

describe('safe errors at the Axios boundary', () => {
  it('returns a safe 403 without clearing a valid session', async () => {
    const token = signIn()
    const { getAdminUser } = await adminService()
    const denied = vi.fn(({ request }: { request: Request }) => {
      checkBearer(request)
      return HttpResponse.json({ error: 'Private provider trace and account details' }, { status: 403 })
    })
    server.use(http.get(testApiUrl + '/auth/admin', denied))
    await expect(getAdminUser()).rejects.toMatchObject({
      kind: 'forbidden', status: 403, message: 'You do not have permission to perform this action.',
    })
    expect(localStorage.getItem(storageKeys.accessToken)).toBe(token)
    expect(denied).toHaveBeenCalledOnce()
  })

  it.each([500, 502, 503, 504])('returns a retryable and sanitized HTTP %s error, without caching it', async (status) => {
    const handler = vi.fn()
      .mockReturnValueOnce(HttpResponse.json({ error: 'Secret dependency failure' }, { status }))
      .mockReturnValueOnce(HttpResponse.json({ events: [event] }))
    server.use(http.get(testApiUrl + '/events', handler))

    const failure = await listEvents({}, true).catch((error: unknown) => error)
    expect(failure).toMatchObject({ kind: 'server', status, retryable: true })
    expect(failure).not.toMatchObject({ message: expect.stringContaining('Secret') })
    await expect(listEvents()).resolves.toEqual({ events: [event] })
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['ERR_NETWORK', 'network', true],
    ['ECONNREFUSED', 'network', true],
    ['ETIMEDOUT', 'timeout', true],
    ['ERR_CANCELED', 'aborted', false],
  ])('normalizes %s transport failures without exposing diagnostic details', async (code, kind, retryable) => {
    const request = api.get('/events', {
      adapter: async (config) => { throw new AxiosError('Raw transport diagnostics', code, config) },
    })
    const failure = await request.catch((error: unknown) => error)
    expect(failure).toMatchObject({ kind, status: null, retryable })
    expect(failure).not.toMatchObject({ message: expect.stringContaining('diagnostics') })
  })

  it('rejects a successful response with an invalid event envelope', async () => {
    server.use(http.get(testApiUrl + '/events', () => HttpResponse.json({ events: [{}] })))
    await expect(listEvents({}, true)).rejects.toMatchObject({
      kind: 'invalid-response', status: null, message: 'The events API returned an unexpected response.',
    })
  })
})

describe('documented admin actions', () => {
  it('reads the admin profile, sends correct payloads, and invalidates cached event queries after writes', async () => {
    signIn(adminUser)
    const admin = await adminService()
    let displayed = event.availableSeats as number
    const list = vi.fn(() => HttpResponse.json({ events: [{ ...event, availableSeats: displayed }] }))
    const create = vi.fn(async ({ request }: { request: Request }) => {
      checkBearer(request, adminUser)
      expect(await request.json()).toEqual(draft)
      return HttpResponse.json({ event }, { status: 201 })
    })
    const update = vi.fn(async ({ request }: { request: Request }) => {
      checkBearer(request, adminUser)
      expect(await request.json()).toEqual({ price: 50 })
      return HttpResponse.json({ event: { ...event, price: 50 } })
    })
    const seats = vi.fn(async ({ request }: { request: Request }) => {
      checkBearer(request, adminUser)
      expect(await request.json()).toEqual({ seats: 3 })
      displayed += 3
      return HttpResponse.json({ event: { ...event, availableSeats: displayed } })
    })
    const remove = vi.fn(({ request }: { request: Request }) => {
      checkBearer(request, adminUser)
      return new HttpResponse(null, { status: 204 })
    })
    server.use(
      http.get(testApiUrl + '/events', list),
      http.get(testApiUrl + '/auth/admin', ({ request }) => {
        checkBearer(request, adminUser)
        return HttpResponse.json({ user: adminUser })
      }),
      http.post(testApiUrl + '/events', create),
      http.put(testApiUrl + '/events/event-1', update),
      http.post(testApiUrl + '/events/event-1/add-seats', seats),
      http.delete(testApiUrl + '/events/event-1', remove),
    )

    await expect(admin.getAdminUser()).resolves.toEqual(adminUser)
    await listEvents({}, true)
    await expect(admin.createEvent(draft)).resolves.toEqual(event)
    await listEvents()
    await expect(admin.updateEvent(event.id, { price: 50 })).resolves.toMatchObject({ price: 50 })
    await listEvents()
    await expect(admin.addEventSeats(event.id, 3)).resolves.toMatchObject({ availableSeats: 23 })
    await expect(listEvents()).resolves.toMatchObject({ events: [{ availableSeats: 23 }] })
    await expect(admin.deleteEvent(event.id)).resolves.toBeUndefined()
    await listEvents()
    expect(list).toHaveBeenCalledTimes(5)
    for (const mutation of [create, update, seats, remove]) expect(mutation).toHaveBeenCalledOnce()
  })
})

describe('documented booking and hold actions', () => {
  it('books through the event route with the tickets field and forwards the optional idempotency key', async () => {
    signIn()
    expect(bookingExtensions.bookEventTickets).toBeTypeOf('function')
    const expected = makeBooking()
    const create = vi.fn(async ({ request }: { request: Request }) => {
      checkBearer(request)
      expect(request.headers.get('Idempotency-Key')).toBe('retry-event-1')
      expect(await request.json()).toEqual({ tickets: 2 })
      return HttpResponse.json({ booking: expected }, { status: 201 })
    })
    server.use(http.post(testApiUrl + '/events/event-1/book', create))

    await expect(bookingExtensions.bookEventTickets(event.id, 2, 'retry-event-1')).resolves.toEqual(expected)
    expect(create).toHaveBeenCalledOnce()
  })

  it('creates, confirms, and cancels holds and refreshes the booking history after confirmation', async () => {
    signIn()
    const expected = makeBooking()
    let history: Booking[] = []
    const getHistory = vi.fn(({ request }: { request: Request }) => {
      checkBearer(request)
      return HttpResponse.json({ bookings: history })
    })
    server.use(
      http.get(testApiUrl + '/bookings/me', getHistory),
      http.post(testApiUrl + '/bookings/holds', async ({ request }) => {
        checkBearer(request)
        expect(await request.json()).toEqual({ eventId: event.id, quantity: 2 })
        return HttpResponse.json({ hold }, { status: 201 })
      }),
      http.post(testApiUrl + '/bookings/holds/hold-id/confirm', async ({ request }) => {
        checkBearer(request)
        expect(await request.text()).toBe('')
        history = [expected]
        return HttpResponse.json({ booking: expected }, { status: 201 })
      }),
      http.delete(testApiUrl + '/bookings/holds/hold-id', ({ request }) => {
        checkBearer(request)
        return new HttpResponse(null, { status: 204 })
      }),
    )

    expect(bookingExtensions.createHold).toBeTypeOf('function')
    await expect(bookings.listBookings()).resolves.toEqual([])
    await expect(bookingExtensions.createHold({ eventId: event.id, quantity: 2 })).resolves.toEqual(hold)
    await expect(bookingExtensions.cancelHold(hold.id)).resolves.toBeUndefined()
    await expect(bookingExtensions.createHold({ eventId: event.id, quantity: 2 })).resolves.toEqual(hold)
    await expect(bookingExtensions.confirmHold(hold.id)).resolves.toEqual(expected)
    await expect(bookings.listBookings()).resolves.toEqual([expected])
    expect(getHistory).toHaveBeenCalledTimes(2)
  })
})
