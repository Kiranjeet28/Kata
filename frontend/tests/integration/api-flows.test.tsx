import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { storageKeys } from '../../src/config/app'
import { useAuth } from '../../src/context/AuthContext'
import { listEvents } from '../../src/services/events'
import { credentials, makeEvent, regularUser, testApiUrl, tokenFor } from '../fixtures'
import { server } from '../mocks/server'
import { renderApp, renderHookWithProviders } from '../render'

describe('frontend with the MSW API', () => {
  it('signs in through HTTP and returns to the personal bookings route', async () => {
    const { user } = renderApp({ path: '/bookings' })
    const input = credentials(regularUser)
    await screen.findByRole('heading', { name: 'Log in' })
    await user.type(screen.getByLabelText('Email'), input.email)
    await user.type(screen.getByLabelText('Password'), input.password)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    const main = screen.getByRole('main')
    expect(await within(main).findByText('You have no bookings yet.')).toBeVisible()
    expect(location.pathname).toBe('/bookings')
    expect(localStorage.getItem(storageKeys.accessToken)).toBe(tokenFor(regularUser))
  })

  it('restores an authenticated Context from a real bearer request', async () => {
    const { result } = renderHookWithProviders(useAuth, { user: regularUser })
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user).toEqual(regularUser)
  })

  it('clears the session when the API rejects its bearer token', async () => {
    const search = vi.fn(({ request }: { request: Request }) => {
      expect(request.headers.get('Authorization')).toBe('Bearer ' + tokenFor(regularUser))
      return HttpResponse.json({ error: 'Session expired' }, { status: 401 })
    })
    server.use(http.get(testApiUrl + '/events/search', search))
    renderApp({ path: '/events/search', user: regularUser })

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
    expect(search).toHaveBeenCalledOnce()
    expect(localStorage.getItem(storageKeys.accessToken)).toBeNull()
  })

  it('coalesces equal queries at the network boundary', async () => {
    const event = makeEvent()
    const list = vi.fn(() => HttpResponse.json({ events: [event] }))
    server.use(http.get(testApiUrl + '/events', list))

    const first = listEvents({ category: 'concert', name: 'Jazz' }, true)
    const second = listEvents({ name: 'Jazz', category: 'concert' })
    await expect(Promise.all([first, second])).resolves.toEqual([{ events: [event] }, { events: [event] }])
    expect(list).toHaveBeenCalledOnce()
  })
})
