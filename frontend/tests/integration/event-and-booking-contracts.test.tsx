import { fireEvent, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it, vi } from 'vitest'
import { routes } from '../../src/config/app'
import { adminUser, makeBooking, makeEvent, regularUser, testApiUrl } from '../fixtures'
import { server } from '../mocks/server'
import { renderApp } from '../render'

it('shows a read-only event code and preserves it when saving other edits', async () => {
  const event = makeEvent()
  const name = 'Updated Jazz Festival'
  const update = vi.fn(async ({ request }: { request: Request }) => {
    expect(await request.json()).toEqual({ name })
    return HttpResponse.json({ event: { ...event, name } })
  })
  server.use(http.put(`${testApiUrl}/events/${event.id}`, update))
  const { user } = renderApp({ path: routes.adminEvents, user: adminUser })
  await user.click(await screen.findByRole('button', { name: 'Edit event' }))
  const editor = within(await screen.findByRole('dialog', { name: 'Edit event' }))
  const code = editor.getByRole('textbox', { name: 'Event code' })
  expect(code).toHaveValue(event.eventCode)
  expect(code).toHaveAttribute('readonly')
  expect(editor.queryByRole('button', { name: 'Change event code' })).not.toBeInTheDocument()
  await user.click(code)
  await user.keyboard('X')
  expect(code).toHaveValue(event.eventCode)
  const eventName = editor.getByRole('textbox', { name: 'Event name' })
  await user.clear(eventName)
  await user.type(eventName, name)
  await user.click(editor.getByRole('button', { name: 'Save changes' }))

  const title = await screen.findByRole('heading', { name })
  const card = title.closest('li')
  expect(card && within(card).getByText(event.eventCode)).toBeVisible()
  expect(update).toHaveBeenCalledOnce()
})

it('leaves event code assignment to the server when creating an event', async () => {
  renderApp({ path: routes.adminCreateEvent, user: adminUser })
  await screen.findByRole('textbox', { name: 'Event name' })

  expect(screen.queryByRole('textbox', { name: 'Event code' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Enter a custom event code' })).not.toBeInTheDocument()
})

it('rejects a reversed search range and clears both date filters', async () => {
  const requests = vi.fn(({ request }: { request: Request }) => {
    const query = new URL(request.url).searchParams
    return HttpResponse.json({ events: [makeEvent({ name: query.has('startDate') ? 'Range match' : 'All dates match' })] })
  })
  server.use(http.get(`${testApiUrl}/events/search`, requests))
  const { user } = renderApp({ path: routes.search, user: regularUser })
  const search = within(await screen.findByRole('search'))
  const start = search.getByLabelText('Start date')
  const end = search.getByLabelText('End date')
  fireEvent.change(start, { target: { value: '2099-07-31' } })
  fireEvent.change(end, { target: { value: '2099-07-01' } })
  await user.click(search.getByRole('button', { name: 'Search events' }))
  expect(search.getByRole('alert')).toHaveTextContent(/end date must not be before start date/i)
  expect(await screen.findByRole('heading', { name: 'All dates match' })).toBeVisible()
  expect(requests).toHaveBeenCalledTimes(1)

  fireEvent.change(end, { target: { value: '2099-08-01' } })
  await user.click(search.getByRole('button', { name: 'Search events' }))
  expect(await screen.findByRole('heading', { name: 'Range match' })).toBeVisible()
  await user.click(search.getByRole('button', { name: 'Clear filters' }))
  expect(start).toHaveValue('')
  expect(end).toHaveValue('')
  expect(await screen.findByRole('heading', { name: 'All dates match' })).toBeVisible()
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
  const booking = { ...makeBooking({ event_id: 'past-event' }), event, currentEventDateTime: event.date }
  server.use(http.get(`${testApiUrl}/bookings/me`, () => HttpResponse.json({ bookings: [booking] })))
  renderApp({ path: routes.bookings, user: regularUser })
  const table = within(await screen.findByRole('table', { name: 'My bookings' }))
  const row = within(table.getByRole('row', { name: new RegExp(event.name) }))

  expect(row.getByRole('button', { name: 'Cancel booking' })).toBeDisabled()
})
