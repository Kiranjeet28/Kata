// @vitest-environment jsdom

import type { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ComponentType, ReactNode } from 'react'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import ts from 'typescript'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const http = vi.hoisted(() => vi.fn())

vi.mock('axios', async (importOriginal) => {
  const axios = await importOriginal<typeof import('axios')>()
  axios.default.defaults.adapter = http
  return axios
})

const source = import.meta.glob('../src/**/*.{ts,tsx}')
const uiSource = import.meta.glob<string>('../src/**/*.tsx', {
  eager: true,
  import: 'default',
  query: '?raw',
})

async function load<T>(path: string): Promise<T> {
  const entry = source[`../src/${path}`]
  expect(entry, `Expected frontend module src/${path}`).toBeTypeOf('function')
  return (await entry()) as T
}

const baseURL = 'https://api.example.test/api'
const tokenKey = 'accessToken'
const user = { id: 'user-id', email: 'person@example.com', role: 'USER' } as const
const admin = { id: 'admin-id', email: 'admin@example.com', role: 'ADMIN' } as const
const password = 'a-valid-password'
const event = {
  id: 'event-id',
  name: 'Summer Jazz Festival',
  venue: 'Riverside Hall',
  category: 'concert' as const,
  eventCode: 'KATA-1',
  availableSeats: 20,
  date: '2099-07-14T19:00:00.000Z',
  price: 45,
}
const booking = {
  id: 'booking-id',
  user_id: user.id,
  event_id: event.id,
  quantity: 2,
  total_price: 90,
  booking_date: '2026-12-12T07:00:00.000Z',
  status: 'confirmed',
} as const
const cancelled = { ...booking, status: 'cancelled' } as const
const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 }
const routes = {
  events: '/events',
  login: '/login',
  register: '/register',
  search: '/events/search',
  bookings: '/bookings',
  admin: '/admin',
} as const

type Account = typeof user | typeof admin
type EventQuery = { name?: string; page?: number; limit?: number }

function tokenFor(account: Account, expiresIn = 3600) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({
    sub: account.id,
    id: account.id,
    role: account.role,
    exp: Math.floor(Date.now() / 1000) + expiresIn,
  })).replace(/=+$/, '')
  return `${header.replace(/=+$/, '')}.${payload}.test-signature`
}

function body(config: AxiosRequestConfig) {
  return typeof config.data === 'string' ? JSON.parse(config.data) : config.data
}

async function reply(method: string, path: string, data: unknown, status = 200) {
  const { AxiosError } = await import('axios')
  http.mockImplementation(async (config: InternalAxiosRequestConfig) => {
    expect(config.method).toBe(method)
    expect(config.url).toBe(path)
    expect(config.baseURL).toBe(baseURL)
    const response = { data, config, headers: {}, status, statusText: String(status) }
    if (status >= 400) {
      throw new AxiosError(String(status), 'ERR_BAD_REQUEST', config, undefined, response)
    }
    return response
  })
}

function requestsTo(path: string): InternalAxiosRequestConfig[] {
  return http.mock.calls.map(([config]) => config).filter((config) => config.url === path)
}

function importsFrom(path: string, code: string) {
  const module = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  return module.statements.filter(ts.isImportDeclaration).map(({ moduleSpecifier }) =>
    ts.isStringLiteral(moduleSpecifier) ? moduleSpecifier.text : '',
  )
}

function respondToApp(account?: Account, initialBooking?: typeof booking) {
  let currentBooking: typeof booking | typeof cancelled | undefined = initialBooking
  http.mockImplementation(async (config: InternalAxiosRequestConfig) => {
    const cancelPath = `/bookings/${booking.id}/cancel`
    expect(config.baseURL).toBe(baseURL)
    if (config.method === 'post' && config.url === cancelPath && currentBooking) {
      currentBooking = cancelled
    }
    const responses: Record<string, unknown> = {
      'get /events': { events: [event] },
      'get /events/search': { events: [event], pagination },
      'get /bookings/me': { bookings: currentBooking ? [currentBooking] : [] },
      [`post ${cancelPath}`]: { booking: currentBooking },
      'get /auth/user': { user: account },
      'get /auth/admin': { user: account },
    }
    const key = `${config.method} ${config.url}`
    expect(responses).toHaveProperty(key)
    return { data: responses[key], config, headers: {}, status: 200, statusText: 'OK' }
  })
}

async function open(path: string) {
  history.replaceState(null, '', path)
  const { default: App } = await load<{ default: ComponentType }>('App.tsx')
  return render(<App />)
}

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('VITE_API_BASE_URL', baseURL)
  http.mockReset()
  http.mockRejectedValue(new Error('Unexpected API request'))
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  localStorage.clear()
  history.replaceState(null, '', '/')
})

describe('application routes and access', () => {
  it.each([
    [routes.events, /events/i],
    [routes.login, /log in|sign in/i],
    [routes.register, /register|sign up|create account/i],
  ])('opens the public route %s for a guest', async (path, heading) => {
    respondToApp()
    await open(path)

    expect(await screen.findByRole('heading', { name: heading })).toBeTruthy()
    expect(location.pathname).toBe(path)
    expect(requestsTo('/auth/user')).toHaveLength(0)
  })

  it.each([routes.login, routes.register])(
    'redirects an authenticated user away from %s',
    async (path) => {
      localStorage.setItem(tokenKey, tokenFor(user))
      respondToApp(user)
      await open(path)

      expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeTruthy()
      expect(location.pathname).toBe(routes.events)
    },
  )

  it('makes the public event route reachable through app navigation', async () => {
    respondToApp()
    await open(routes.login)

    const navigation = await screen.findByRole('navigation', { name: 'Main navigation' })
    fireEvent.click(within(navigation).getByRole('link', { name: /events/i }))

    expect(await screen.findByRole('heading', { name: event.name })).toBeTruthy()
    expect(location.pathname).toBe(routes.events)
  })

  it.each([routes.search, routes.bookings, routes.admin])(
    'redirects a guest away from %s before making a protected request',
    async (path) => {
      respondToApp()
      await open(path)

      expect(await screen.findByRole('heading', { name: /log in|sign in/i })).toBeTruthy()
      expect(location.pathname).toBe(routes.login)
      expect(requestsTo('/events/search')).toHaveLength(0)
      expect(requestsTo('/bookings/me')).toHaveLength(0)
      expect(requestsTo('/auth/admin')).toHaveLength(0)
    },
  )

  it('allows a signed-in USER to load their bookings', async () => {
    const token = tokenFor(user)
    localStorage.setItem(tokenKey, token)
    respondToApp(user)
    await open(routes.bookings)

    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeTruthy()
    await waitFor(() => expect(requestsTo('/bookings/me')).toHaveLength(1))
    expect(requestsTo('/bookings/me')[0].headers.get('Authorization')).toBe(`Bearer ${token}`)
  })

  it('blocks a signed-in USER from the admin route', async () => {
    localStorage.setItem(tokenKey, tokenFor(user))
    respondToApp(user)
    await open(routes.admin)

    expect(await screen.findByRole('heading', { name: /access denied|forbidden|unauthorized/i })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /admin/i })).toBeNull()
    expect(requestsTo('/auth/admin')).toHaveLength(0)
  })

  it('opens the admin route for an authenticated ADMIN', async () => {
    localStorage.setItem(tokenKey, tokenFor(admin))
    respondToApp(admin)
    await open(routes.admin)

    expect(await screen.findByRole('heading', { name: /admin/i })).toBeTruthy()
    expect(location.pathname).toBe(routes.admin)
  })

  it('renders the normalized API error when loading the public event list fails', async () => {
    await reply('get', '/events', { error: 'Events are temporarily unavailable' }, 503)
    await open(routes.events)

    expect((await screen.findByRole('alert')).textContent).toContain('Events are temporarily unavailable')
  })

  it('shows a catalog error when the event endpoint returns HTML with a successful status', async () => {
    await reply('get', '/events', '<!doctype html><title>Frontend fallback</title>')
    await open(routes.events)

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeTruthy()
    expect((await screen.findByRole('alert')).textContent).toContain('The events API returned an unexpected response.')
    expect(screen.queryByRole('heading', { name: /something went wrong/i })).toBeNull()
  })

  it('shows the updated booking status after cancellation on the bookings screen', async () => {
    const token = tokenFor(user)
    localStorage.setItem(tokenKey, token)
    respondToApp(user, booking)
    await open(routes.bookings)

    const table = within(await screen.findByRole('table', { name: 'My bookings' }))
    expect(table.getByText(/^confirmed$/i)).toBeTruthy()
    fireEvent.click(table.getByRole('button', { name: /cancel booking/i }))
    const confirmation = await screen.findByRole('dialog', { name: /cancel booking/i })
    fireEvent.click(within(confirmation).getByRole('button', { name: /confirm cancellation/i }))

    expect(await table.findByText(/^cancelled$/i)).toBeTruthy()
    expect(table.queryByText(/^confirmed$/i)).toBeNull()
    const requests = requestsTo(`/bookings/${booking.id}/cancel`)
    expect(requests).toHaveLength(1)
    expect(requests[0].method).toBe('post')
    expect(requests[0].headers.get('Authorization')).toBe(`Bearer ${token}`)
  })
})

type AuthState = {
  user: Account | null
  accessToken: string | null
  status: 'loading' | 'authenticated' | 'unauthenticated'
  login(input: { email: string; password: string }): Promise<void>
  logout(): void
}

function authContext() {
  return load<{
    AuthProvider: ComponentType<{ children: ReactNode }>
    useAuth(): AuthState
  }>('context/AuthContext.tsx')
}

describe('authentication state', () => {
  it('shares login and logout state across two context subscribers', async () => {
    const accessToken = tokenFor(user)
    await reply('post', '/auth/login', { user, accessToken })
    const { AuthProvider, useAuth } = await authContext()
    const { result } = renderHook(() => [useAuth(), useAuth()], { wrapper: AuthProvider })

    await waitFor(() => expect(result.current[1].status).toBe('unauthenticated'))
    await act(() => result.current[0].login({ email: user.email, password }))

    expect(body(requestsTo('/auth/login')[0])).toEqual({ email: user.email, password })
    expect(result.current[1]).toMatchObject({ user, accessToken, status: 'authenticated' })
    expect(localStorage.getItem(tokenKey)).toBe(accessToken)

    act(() => result.current[1].logout())

    expect(result.current[0]).toMatchObject({ user: null, accessToken: null, status: 'unauthenticated' })
    expect(localStorage.getItem(tokenKey)).toBeNull()
  })

  it('restores the current user with the stored bearer token', async () => {
    const accessToken = tokenFor(admin)
    localStorage.setItem(tokenKey, accessToken)
    await reply('get', '/auth/user', { user: admin })
    const { AuthProvider, useAuth } = await authContext()
    const { result } = renderHook(useAuth, { wrapper: AuthProvider })

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current).toMatchObject({ user: admin, accessToken })
    expect(requestsTo('/auth/user')[0].headers.get('Authorization')).toBe(`Bearer ${accessToken}`)
  })

  it('discards an expired JWT before sending a current-user request', async () => {
    localStorage.setItem(tokenKey, tokenFor(user, -3600))
    const { AuthProvider, useAuth } = await authContext()
    const { result } = renderHook(useAuth, { wrapper: AuthProvider })

    await waitFor(() => expect(result.current.status).toBe('unauthenticated'))
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(tokenKey)).toBeNull()
    expect(http).not.toHaveBeenCalled()
  })

  it('clears the active context session when a protected request returns 401', async () => {
    localStorage.setItem(tokenKey, tokenFor(user))
    await reply('get', '/auth/user', { user })
    const { AuthProvider, useAuth } = await authContext()
    const { result } = renderHook(useAuth, { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.status).toBe('authenticated'))

    await reply('get', '/bookings/me', { error: 'Session expired' }, 401)
    const { listBookings } = await bookingService()
    await act(async () => {
      await expect(listBookings()).rejects.toMatchObject({ status: 401, message: 'Session expired' })
    })

    expect(result.current).toMatchObject({ user: null, accessToken: null, status: 'unauthenticated' })
    expect(localStorage.getItem(tokenKey)).toBeNull()
  })
})

function eventService() {
  return load<{
    listEvents(query?: EventQuery): Promise<{ events: Array<typeof event> }>
    searchEvents(query: EventQuery): Promise<{ events: Array<typeof event>; pagination: typeof pagination }>
    updateEvent(id: string, change: Partial<Omit<typeof event, 'id'>>): Promise<typeof event>
  }>('services/events.ts')
}

function bookingService() {
  return load<{
    listBookings(): Promise<Array<typeof booking | typeof cancelled>>
    createBooking(input: { eventId: string; quantity: number }, idempotencyKey?: string): Promise<typeof booking>
    cancelBooking(id: string): Promise<typeof cancelled>
  }>('services/bookings.ts')
}

describe('Axios services and shared data', () => {
  it('deduplicates concurrent event reads, caches by query, and refetches after TTL', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { eventCacheTtlMs } = await load<{ eventCacheTtlMs: number }>('config/app.ts')
    await reply('get', '/events', { events: [event] })
    const { listEvents } = await eventService()

    const query = { name: 'Summer', page: 1, limit: 20 }
    const first = listEvents(query)
    const concurrent = listEvents({ limit: 20, page: 1, name: 'Summer' })
    await expect(Promise.all([first, concurrent])).resolves.toEqual([
      { events: [event] }, { events: [event] },
    ])
    await listEvents(query)
    expect(requestsTo('/events')).toHaveLength(1)
    expect(requestsTo('/events')[0].params).toEqual(query)
    expect(requestsTo('/events')[0].headers.get('Authorization')).toBeUndefined()

    await listEvents({ ...query, page: 2 })
    expect(requestsTo('/events')).toHaveLength(2)

    vi.setSystemTime(Date.now() + eventCacheTtlMs + 1)
    await listEvents(query)
    expect(requestsTo('/events')).toHaveLength(3)
  })

  it('passes query and bearer token to protected event search and preserves pagination', async () => {
    const token = tokenFor(user)
    localStorage.setItem(tokenKey, token)
    await reply('get', '/events/search', { events: [event], pagination })
    const { searchEvents } = await eventService()
    const query = { name: 'Summer', page: 1, limit: 20 }

    await expect(searchEvents(query)).resolves.toEqual({ events: [event], pagination })
    expect(requestsTo('/events/search')[0].params).toEqual(query)
    expect(requestsTo('/events/search')[0].headers.get('Authorization')).toBe(`Bearer ${token}`)
  })

  it('invalidates cached event reads after an admin update succeeds', async () => {
    const token = tokenFor(admin)
    localStorage.setItem(tokenKey, token)
    const { listEvents, updateEvent } = await eventService()
    await reply('get', '/events', { events: [event] })
    await listEvents()

    const change = { price: 50 }
    const updated = { ...event, ...change }
    const path = `/events/${event.id}`
    await reply('put', path, { event: updated })
    await expect(updateEvent(event.id, change)).resolves.toEqual(updated)
    expect(body(requestsTo(path)[0])).toEqual(change)
    expect(requestsTo(path)[0].headers.get('Authorization')).toBe(`Bearer ${token}`)

    await reply('get', '/events', { events: [updated] })
    await expect(listEvents()).resolves.toEqual({ events: [updated] })
    expect(requestsTo('/events')).toHaveLength(2)
  })

  it('creates and cancels bookings without leaving a stale list', async () => {
    const token = tokenFor(user)
    localStorage.setItem(tokenKey, token)
    const { listBookings, createBooking, cancelBooking } = await bookingService()
    await reply('get', '/bookings/me', { bookings: [] })
    await expect(listBookings()).resolves.toEqual([])

    const input = { eventId: event.id, quantity: 2 }
    await reply('post', '/bookings', { booking }, 201)
    await expect(createBooking(input, 'unique-retry-key')).resolves.toEqual(booking)
    expect(body(requestsTo('/bookings')[0])).toEqual(input)
    expect(requestsTo('/bookings')[0].headers.get('Idempotency-Key')).toBe('unique-retry-key')
    expect(requestsTo('/bookings')[0].headers.get('Authorization')).toBe(`Bearer ${token}`)

    await reply('get', '/bookings/me', { bookings: [booking] })
    await expect(listBookings()).resolves.toEqual([booking])

    const cancelPath = `/bookings/${booking.id}/cancel`
    await reply('post', cancelPath, { booking: cancelled })
    await expect(cancelBooking(booking.id)).resolves.toEqual(cancelled)
    expect(requestsTo(cancelPath)[0].headers.get('Authorization')).toBe(`Bearer ${token}`)

    await reply('get', '/bookings/me', { bookings: [cancelled] })
    await expect(listBookings()).resolves.toEqual([cancelled])
    expect(requestsTo('/bookings/me')).toHaveLength(3)
  })

  it('normalizes the API error envelope for a failed booking', async () => {
    localStorage.setItem(tokenKey, tokenFor(user))
    await reply('post', '/bookings', { error: 'Insufficient seats' }, 400)
    const { createBooking } = await bookingService()

    await expect(createBooking({ eventId: event.id, quantity: 2 })).rejects.toMatchObject({
      status: 400,
      message: 'Insufficient seats',
    })
  })

  it('does not share cached bookings after the session changes', async () => {
    localStorage.setItem(tokenKey, tokenFor(user))
    const { listBookings } = await bookingService()
    await reply('get', '/bookings/me', { bookings: [booking] })
    await expect(listBookings()).resolves.toEqual([booking])

    const token = tokenFor(admin)
    localStorage.setItem(tokenKey, token)
    await reply('get', '/bookings/me', { bookings: [] })
    await expect(listBookings()).resolves.toEqual([])
    expect(requestsTo('/bookings/me')).toHaveLength(2)
    expect(requestsTo('/bookings/me')[1].headers.get('Authorization')).toBe(`Bearer ${token}`)
  })
})

describe('shared frontend contracts', () => {
  it('accepts caller-supplied actions in the shared event card', async () => {
    const { EventCard } = await load<{
      EventCard: ComponentType<{ event: typeof event; children: ReactNode }>
    }>('components/EventCard.tsx')
    const onBook = vi.fn()
    const { rerender } = render(<EventCard event={event}><button onClick={onBook}>Book tickets</button></EventCard>)

    expect(screen.getByRole('heading', { name: event.name })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Book tickets' }))
    expect(onBook).toHaveBeenCalledOnce()

    rerender(<EventCard event={event}><button>Edit event</button></EventCard>)
    expect(screen.getByRole('heading', { name: event.name })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Edit event' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Book tickets' })).toBeNull()
  })

  it('composes the shared event card in multiple UI modules', () => {
    const consumers = Object.entries(uiSource).filter(([path, code]) =>
      importsFrom(path, code).some((specifier) => /(?:^|\/)components\/EventCard(?:\.tsx)?$/.test(specifier)),
    )

    expect(consumers.length, `EventCard consumers: ${consumers.map(([path]) => path).join(', ')}`).toBeGreaterThanOrEqual(2)
  })

  it('keeps Axios imports in the service layer and out of React UI modules', () => {
    expect(source['../src/services/events.ts']).toBeTypeOf('function')
    expect(source['../src/services/bookings.ts']).toBeTypeOf('function')

    const axiosConsumers = Object.entries(uiSource).filter(([path, code]) =>
      importsFrom(path, code).some((specifier) => specifier === 'axios' || specifier.startsWith('axios/')),
    )
    expect(axiosConsumers.map(([path]) => path)).toEqual([])
  })

  it('keeps route paths, session keys, HTTP statuses, and permission lists in shared configuration', async () => {
    const config = await load<{
      routes: Record<string, string>
      storageKeys: { accessToken: string }
      httpStatus: { unauthorized: number; forbidden: number }
      permissions: { manageEvents: string[] }
    }>('config/app.ts')

    expect(config.routes).toMatchObject(routes)
    expect(config.storageKeys.accessToken).toBe(tokenKey)
    expect(config.httpStatus).toMatchObject({ unauthorized: 401, forbidden: 403 })
    expect(config.permissions.manageEvents).toEqual(['ADMIN'])
  })

  it('formats prices using the supplied locale and currency', async () => {
    const { formatPrice } = await load<{
      formatPrice(price: number, locale: string, currency: string): string
    }>('utils/format.ts')

    expect(formatPrice(45, 'en-US', 'USD')).toBe('$45.00')
    expect(formatPrice(0, 'en-GB', 'GBP')).toBe('£0.00')
  })

  it('checks admin permissions for ADMIN, USER, and guests', async () => {
    const { canManageEvents } = await load<{
      canManageEvents(role: Account['role'] | null): boolean
    }>('utils/permissions.ts')

    expect(canManageEvents('ADMIN')).toBe(true)
    expect(canManageEvents('USER')).toBe(false)
    expect(canManageEvents(null)).toBe(false)
  })

  it('normalizes errors without an HTTP response', async () => {
    const { normalizeApiError } = await load<{
      normalizeApiError(error: unknown): { message: string; status: number | null }
    }>('utils/errors.ts')

    expect(normalizeApiError(new Error('Network unavailable'))).toMatchObject({
      message: 'Network unavailable',
      status: null,
    })
  })

  it('catches a render error and displays an accessible fallback', async () => {
    const { ErrorBoundary } = await load<{
      ErrorBoundary: ComponentType<{ children: ReactNode }>
    }>('components/ErrorBoundary.tsx')
    const diagnostic = 'internal diagnostic from a broken child'
    const onCaughtError = vi.fn()

    function Broken(): never {
      throw new Error(diagnostic)
    }

    render(<ErrorBoundary><Broken /></ErrorBoundary>, { onCaughtError })

    const fallback = screen.getByRole('alert')
    expect(fallback.textContent).toMatch(/something went wrong/i)
    expect(fallback.textContent).not.toContain(diagnostic)
    expect(onCaughtError).toHaveBeenCalled()
  })

  it('type-checks request and response contracts with strict TypeScript', () => {
    const fixture = join(dirname(fileURLToPath(import.meta.url)), 'contracts.ts')
    const program = ts.createProgram([fixture], {
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      types: [],
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    })

    const messages = ts.getPreEmitDiagnostics(program).map((diagnostic) =>
      ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
    )
    expect(messages).toEqual([])
  })
})
