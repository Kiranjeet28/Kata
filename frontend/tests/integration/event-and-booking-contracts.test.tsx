import { fireEvent, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it, vi } from 'vitest'
import { routes } from '../../src/config/app'
import { adminUser, makeBooking, makeEvent, regularUser, testApiUrl } from '../fixtures'
import { server } from '../mocks/server'
import { renderApp } from '../render'

it('sends the revised event code and shows a duplicate-code error in the edit form', async () => {
  const event = makeEvent()
  const update = vi.fn(async ({ request }: { request: Request }) => {
    expect(await request.json()).toEqual({ eventCode: 'ALREADY-USED' })
    return HttpResponse.json({ error: 'Event code already exists' }, { status: 409 })
  })
  server.use(http.put(`${testApiUrl}/events/${event.id}`, update))
  const { user } = renderApp({ path: routes.adminEvents, user: adminUser })
  await user.click(await screen.findByRole('button', { name: 'Edit event' }))
  const editor = within(await screen.findByRole('dialog', { name: 'Edit event' }))
  const code = editor.getByRole('textbox', { name: 'Event code' })
  expect(code).toHaveValue(event.eventCode)
  await user.clear(code)
  await user.type(code, 'ALREADY-USED')
  await user.click(editor.getByRole('button', { name: 'Save changes' }))

  expect(await editor.findByRole('alert')).toHaveTextContent('Event code already exists')
  expect(update).toHaveBeenCalledOnce()
})

it('combines an inclusive date range with a name filter in the event search request', async () => {
  const match = makeEvent({ name: 'Summer Jazz' })
  server.use(http.get(`${testApiUrl}/events/search`, ({ request }) => {
    const query = new URL(request.url).searchParams
    if (query.get('startDate') === '2099-07-01' && query.get('endDate') === '2099-07-31' && query.get('name') === 'Jazz') {
      return HttpResponse.json({ events: [match] })
    }
    return HttpResponse.json({ events: [] })
  }))
  const { user } = renderApp({ path: routes.search, user: regularUser })
  const search = within(await screen.findByRole('search'))
  await user.type(search.getByLabelText('Event name'), 'Jazz')
  fireEvent.change(search.getByLabelText('Start date'), { target: { value: '2099-07-01' } })
  fireEvent.change(search.getByLabelText('End date'), { target: { value: '2099-07-31' } })
  await user.click(search.getByRole('button', { name: 'Search events' }))

  expect(await screen.findByRole('heading', { name: match.name })).toBeVisible()
})

it('shows the event name in booking history and disables cancellation after the event starts', async () => {
  const event = { name: 'Past Jazz Festival', date: '2000-01-01T19:00:00.000Z' }
  const booking = { ...makeBooking(), event }
  server.use(http.get(`${testApiUrl}/bookings/me`, () => HttpResponse.json({ bookings: [booking] })))
  renderApp({ path: routes.bookings, user: regularUser })
  const table = within(await screen.findByRole('table', { name: 'My bookings' }))
  const row = within(table.getByRole('row', { name: new RegExp(event.name) }))

  expect(row.getByRole('button', { name: 'Cancel booking' })).toBeDisabled()
})
