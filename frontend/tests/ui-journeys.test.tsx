// @vitest-environment jsdom

import type { InternalAxiosRequestConfig } from 'axios'
import type { ComponentType } from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const transport = vi.hoisted(() => vi.fn())

vi.mock('axios', async (importOriginal) => {
  const axios = await importOriginal<typeof import('axios')>()
  axios.default.defaults.adapter = transport
  return axios
})

const source = import.meta.glob('../src/**/*.{ts,tsx}')
const apiBaseUrl = 'https://api.example.test/api'
const account = { id: 'user-id', email: 'person@example.com', role: 'USER' } as const
const administrator = { id: 'admin-id', email: 'admin@example.com', role: 'ADMIN' } as const
const password = 'test-password'
const event = {
  id: 'event-id',
  name: 'Late Night Jazz',
  venue: 'Riverside Hall',
  category: 'concert' as const,
  eventCode: 'KATA-1',
  availableSeats: 20,
  date: '2099-07-14T19:00:00.000Z',
  price: 45,
}
const booking = {
  id: 'booking-id',
  event_id: event.id,
  user_id: account.id,
  quantity: 2,
  total_price: 90,
  booking_date: '2026-12-13T07:00:00.000Z',
  status: 'confirmed',
}

type Account = typeof account | typeof administrator
type ApiResponse = { status?: number; data: unknown }
type Responder = (request: InternalAxiosRequestConfig) => ApiResponse | Promise<ApiResponse>

const pages = [
  { path: '/', access: 'public', heading: /event ticket booking system/i },
  { path: '/events', access: 'public', heading: /event ticket booking system/i },
  { path: '/login', access: 'public', heading: /^log in$/i },
  { path: '/register', access: 'public', heading: /^register$/i },
  { path: '/events/search', access: 'authenticated', heading: /search events/i },
  { path: '/bookings', access: 'authenticated', heading: /my bookings/i },
  { path: '/admin', access: 'admin', heading: /admin dashboard/i },
  { path: '/admin/events', access: 'admin', heading: /manage events/i },
  { path: '/admin/events/new', access: 'admin', heading: /create event/i },
  { path: '/admin/bookings', access: 'admin', heading: /booking oversight/i },
] as const

function jwtFor(user: Account) {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  const claims = { sub: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + 3600 }
  return [encode({ alg: 'HS256' }), encode(claims), 'smoke-test-signature'].join('.')
}

function payload(request: InternalAxiosRequestConfig) {
  return typeof request.data === 'string' ? JSON.parse(request.data) : request.data
}

function requests(method: string, url: string): InternalAxiosRequestConfig[] {
  return transport.mock.calls.map(([request]) => request).filter(
    (request) => request.method === method && request.url === url,
  )
}

async function serve(respond: Responder) {
  const { AxiosError } = await import('axios')
  transport.mockImplementation(async (config: InternalAxiosRequestConfig) => {
    expect(config.baseURL).toBe(apiBaseUrl)
    const { status = 200, data } = await respond(config)
    const response = { status, data, headers: {}, statusText: String(status), config }

    if (status >= 400) {
      throw new AxiosError(String(status), 'ERR_BAD_REQUEST', config, undefined, response)
    }
    return response
  })
}

function fixtures(user?: Account): Responder {
  return (request) => {
    const key = [request.method, request.url].join(' ')
    const responses: Record<string, ApiResponse> = {
      'get /events': { data: { events: [event] } },
      'get /events/search': { data: { events: [event], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } } },
      'get /auth/user': user ? { data: { user } } : { status: 401, data: { error: 'Authentication required' } },
      'get /auth/admin': user?.role === 'ADMIN' ? { data: { user } } : { status: 403, data: { error: 'Admin access required' } },
      'get /bookings/me': { data: { bookings: [] } },
    }
    return responses[key] ?? { status: 404, data: { error: 'Endpoint not defined in the test API' } }
  }
}

async function openPage(path: string, user?: Account, respond: Responder = fixtures(user)) {
  if (user) localStorage.setItem('accessToken', jwtFor(user))
  await serve(respond)
  history.replaceState(null, '', path)
  const { default: App } = await source['../src/App.tsx']() as { default: ComponentType }
  return render(<App />)
}

function clickLink(name: string | RegExp) {
  const navigation = screen.getByRole('navigation', { name: /main navigation/i })
  fireEvent.click(within(navigation).getByRole('link', { name }))
}

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('VITE_API_BASE_URL', apiBaseUrl)
  transport.mockReset()
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  localStorage.clear()
  history.replaceState(null, '', '/')
})

describe('page inventory and structural wireframes', () => {
  it('registers a distinct lazy page module for every required route', async () => {
    const registryModule = source['../src/routes/routeRegistry.ts']
    expect(registryModule, 'Expected a shared route registry').toBeTypeOf('function')
    const { routeRegistry } = await registryModule() as {
      routeRegistry: Array<{ path: string; access: string; load: () => Promise<{ default: ComponentType }> }>
    }
    const pageComponents = new Set<ComponentType>()

    for (const { path, access } of pages) {
      const route = routeRegistry.find((entry) => entry.path === path)
      expect(route, path).toMatchObject({ path, access, load: expect.any(Function) })
      if (!route) continue

      const page = await route.load()
      expect(page.default, path).toBeTypeOf('function')
      pageComponents.add(page.default)
    }
    expect(pageComponents.size).toBe(pages.length)
  })

  it.each(pages)('exposes the semantic shell and primary region on $path', async ({ path, access, heading }) => {
    const user = access === 'admin' ? administrator : access === 'authenticated' ? account : undefined
    await openPage(path, user)
    const title = await screen.findByRole('heading', { level: 1, name: heading })

    expect(screen.getByRole('banner').tagName).toBe('HEADER')
    expect(within(screen.getByRole('banner')).getByRole('navigation', { name: /main navigation/i }).tagName).toBe('NAV')
    expect(screen.getByRole('main').tagName).toBe('MAIN')
    expect(screen.getByRole('contentinfo').tagName).toBe('FOOTER')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    const region = within(screen.getByRole('main')).getByRole('region', { name: heading })
    expect(region.tagName).toBe('SECTION')
    expect(region.contains(title)).toBe(true)
  })
})

describe('public and signed-in navigation', () => {
  it('registers from the public navigation and offers a link back to sign-in', async () => {
    const fallback = fixtures()
    await openPage('/events', undefined, (request) => {
      if (request.method === 'post' && request.url === '/auth/register') {
        expect(payload(request)).toEqual({ email: account.email, password })
        return { status: 201, data: { user: account } }
      }
      if (request.method === 'post' && request.url === '/auth/login') {
        return { status: 400, data: { error: 'Email confirmation required' } }
      }
      return fallback(request)
    })

    await screen.findByRole('heading', { name: event.name })
    clickLink(/^register$/i)
    await screen.findByRole('heading', { level: 1, name: /^register$/i })
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: account.email } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: /^register$/i }))

    expect(await screen.findByText(/account created/i)).toBeTruthy()
    const signInLink = within(screen.getByRole('main')).getByRole('link', { name: /log in/i })
    fireEvent.click(signInLink)
    await screen.findByRole('heading', { level: 1, name: /^log in$/i })
    expect(location.pathname).toBe('/login')
  })

  it('returns to the original protected destination after successful sign-in', async () => {
    const accessToken = jwtFor(account)
    const fallback = fixtures(account)
    await openPage('/bookings', undefined, (request) => {
      if (request.method === 'post' && request.url === '/auth/login') {
        expect(payload(request)).toEqual({ email: account.email, password })
        return { data: { accessToken, user: account } }
      }
      return fallback(request)
    })

    await screen.findByRole('heading', { level: 1, name: /^log in$/i })
    expect(requests('get', '/bookings/me')).toHaveLength(0)
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: account.email } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }))

    await screen.findByRole('heading', { level: 1, name: /my bookings/i })
    expect(location.pathname).toBe('/bookings')
    await waitFor(() => expect(requests('get', '/bookings/me')).toHaveLength(1))
    expect(requests('get', '/bookings/me')[0].headers.get('Authorization')).toBe('Bearer ' + accessToken)
  })

  it('searches events, confirms a booking, and cancels it from My bookings', async () => {
    let saved: typeof booking | undefined
    const fallback = fixtures(account)
    await openPage('/events', account, (request) => {
      if (request.method === 'post' && request.url === '/bookings') {
        expect(payload(request)).toEqual({ eventId: event.id, quantity: 2 })
        saved = { ...booking }
        return { status: 201, data: { booking: saved } }
      }
      if (request.method === 'get' && request.url === '/bookings/me') {
        return { data: { bookings: saved ? [saved] : [] } }
      }
      if (request.method === 'post' && request.url === '/bookings/' + booking.id + '/cancel') {
        saved = { ...booking, status: 'cancelled' }
        return { data: { booking: saved } }
      }
      return fallback(request)
    })

    await screen.findByRole('heading', { name: event.name })
    fireEvent.click(screen.getByRole('button', { name: /search & filter events/i }))
    fireEvent.change(screen.getByRole('searchbox', { name: /search events/i }), { target: { value: 'Jazz' } })
    expect(screen.getByRole('heading', { name: event.name })).toBeVisible()

    fireEvent.click(await screen.findByRole('button', { name: /^book tickets$/i }))
    const bookDialog = await screen.findByRole('dialog', { name: /book tickets/i })
    fireEvent.change(within(bookDialog).getByRole('spinbutton', { name: /tickets/i }), { target: { value: '2' } })
    fireEvent.click(within(bookDialog).getByRole('button', { name: /confirm booking/i }))
    expect(await screen.findByText(/booking confirmed/i)).toBeTruthy()

    clickLink(/my bookings/i)
    await screen.findByRole('heading', { level: 1, name: /my bookings/i })
    const bookings = await screen.findByRole('table', { name: /my bookings/i })
    const row = await within(bookings).findByRole('row', { name: /confirmed/i })
    fireEvent.click(within(row).getByRole('button', { name: /cancel booking/i }))
    const cancelDialog = await screen.findByRole('dialog', { name: /cancel booking/i })
    fireEvent.click(within(cancelDialog).getByRole('button', { name: /confirm cancellation/i }))
    expect(await within(bookings).findByRole('cell', { name: /^cancelled$/i })).toBeTruthy()
    expect(requests('post', '/bookings/' + booking.id + '/cancel')).toHaveLength(1)
  })
})

describe('administrator navigation and authorization', () => {
  it.each(pages.filter(({ access }) => access === 'admin'))(
    'redirects guests away from $path before making an admin request',
    async ({ path }) => {
      await openPage(path)
      expect(await screen.findByRole('heading', { level: 1, name: /^log in$/i })).toBeTruthy()
      expect(location.pathname).toBe('/login')
      expect(requests('get', '/auth/admin')).toHaveLength(0)
    },
  )

  it.each(pages.filter(({ access }) => access === 'admin'))(
    'omits admin navigation and blocks regular users on $path',
    async ({ path }) => {
      await openPage(path, account)
      expect(await screen.findByRole('heading', { name: /access denied/i })).toBeTruthy()
      const navigation = screen.getByRole('navigation', { name: /main navigation/i })
      expect(within(navigation).queryByRole('link', { name: /admin|manage events|booking oversight/i })).toBeNull()
      expect(requests('get', '/auth/admin')).toHaveLength(0)
    },
  )

  it('opens event management from the dashboard and creates an event with the documented payload', async () => {
    const fallback = fixtures(administrator)
    const input = { name: 'Evening Quartet', venue: 'Main Hall', category: 'concert' as const, date: '2099-08-01T12:00:00.000Z', price: 60, availableSeats: 25 }
    const draftDate = new Date(input.date)
    const localDate = new Date(draftDate.getTime() - draftDate.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
    const created = { ...input, id: 'new-event-id', eventCode: 'KATA-NEW' }
    let events = [event]
    await openPage('/admin', administrator, (request) => {
      if (request.method === 'post' && request.url === '/events') {
        expect(payload(request)).toEqual(input)
        expect(request.headers.get('Authorization')).toMatch(/^Bearer \S+$/)
        events = [...events, created]
        return { status: 201, data: { event: created } }
      }
      if (request.method === 'get' && request.url === '/events') {
        return { data: { events } }
      }
      return fallback(request)
    })

    await screen.findByRole('heading', { level: 1, name: /admin dashboard/i })
    fireEvent.click(within(screen.getByRole('main')).getByRole('link', { name: /^manage events$/i }))
    await screen.findByRole('heading', { level: 1, name: /manage events/i })
    fireEvent.click(screen.getByRole('button', { name: /add event/i }))
    const editor = within(await screen.findByRole('dialog', { name: 'Add Event' }))

    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: input.name } })
    fireEvent.change(screen.getByLabelText(/^venue$/i), { target: { value: input.venue } })
    fireEvent.change(screen.getByLabelText(/^category$/i), { target: { value: input.category } })
    fireEvent.change(screen.getByLabelText(/date and time/i), { target: { value: localDate } })
    fireEvent.change(screen.getByLabelText(/^price$/i), { target: { value: String(input.price) } })
    fireEvent.change(screen.getByLabelText(/available seats/i), { target: { value: String(input.availableSeats) } })
    fireEvent.click(editor.getByRole('button', { name: /^add event$/i }))

    expect(await screen.findByRole('heading', { name: /evening quartet/i })).toBeTruthy()
    expect(location.pathname).toBe('/admin/events')
    expect(requests('post', '/events')).toHaveLength(1)
  })

  it('links the dashboard to the guarded booking oversight page', async () => {
    await openPage('/admin', administrator)
    await screen.findByRole('heading', { level: 1, name: /admin dashboard/i })
    fireEvent.click(screen.getByRole('link', { name: /^booking oversight$/i }))
    expect(await screen.findByRole('heading', { level: 1, name: /booking oversight/i })).toBeTruthy()
    expect(location.pathname).toBe('/admin/bookings')
    expect(requests('get', '/bookings/me')).toHaveLength(0)
  })

  it('updates an event from the management cards using a partial event payload', async () => {
    const fallback = fixtures(administrator)
    const revised = { ...event, price: 65 }
    let current = event
    await openPage('/admin/events', administrator, (request) => {
      if (request.method === 'put' && request.url === '/events/' + event.id) {
        expect(payload(request)).toEqual({ price: revised.price })
        expect(request.headers.get('Authorization')).toMatch(/^Bearer \S+$/)
        current = revised
        return { data: { event: current } }
      }
      if (request.method === 'get' && request.url === '/events') return { data: { events: [current] } }
      return fallback(request)
    })

    const eventHeading = await screen.findByRole('heading', { name: /late night jazz/i })
    const row = eventHeading.closest('li')
    expect(row).not.toBeNull()
    if (!row) throw new Error('Expected an event card list item')
    fireEvent.click(within(row).getByRole('button', { name: /edit event/i }))
    const dialog = await screen.findByRole('dialog', { name: /edit event/i })
    fireEvent.change(within(dialog).getByRole('spinbutton', { name: /price/i }), { target: { value: '65' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /save changes/i }))

    expect(await within(row).findByText(/65/)).toBeTruthy()
    expect(requests('put', '/events/' + event.id)).toHaveLength(1)
  })
})

describe('feedback across journeys', () => {
  it('announces the loading state and offers a useful next action for empty results', async () => {
    let resolveEvents!: (response: ApiResponse) => void
    const pendingEvents = new Promise<ApiResponse>((resolve) => { resolveEvents = resolve })
    const fallback = fixtures()
    await openPage('/events', undefined, (request) => request.url === '/events' ? pendingEvents : fallback(request))

    await screen.findByRole('heading', { level: 2, name: /upcoming events/i })
    const status = await screen.findByRole('status')
    expect(status.textContent).toMatch(/loading events/i)
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(screen.getByRole('main').querySelector('[aria-busy="true"]')).toBeTruthy()
    resolveEvents({ data: { events: [] } })

    expect(await screen.findByText(/no upcoming events/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /refresh events/i })).toBeTruthy()
    expect(screen.getByRole('main').querySelector('[aria-busy="true"]')).toBeNull()
  })

  it('announces the normalized API error inside the events region with an action to retry', async () => {
    await openPage('/events', undefined, () => ({ status: 503, data: { error: 'Events are temporarily unavailable' } }))
    const main = screen.getByRole('main')
    expect((await within(main).findByRole('alert')).textContent).toContain('Events are temporarily unavailable')
    expect(within(main).getByRole('button', { name: /try again/i })).toBeTruthy()
  })
})
