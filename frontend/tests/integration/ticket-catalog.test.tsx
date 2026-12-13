import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { BookTicketsForm } from '../../src/components/BookTicketsForm'
import { routes } from '../../src/config/app'
import { invalidateEventQueries } from '../../src/services/queryCache'
import { adminUser, makeBooking, makeEvent, regularUser, testApiUrl } from '../fixtures'
import { makeApiHandlers } from '../mocks/handlers'
import { server } from '../mocks/server'
import { renderApp, renderWithProviders } from '../render'

it('lets guests filter by event code and prompts sign-in from the matched ticket', async () => {
  invalidateEventQueries()
  const event = makeEvent()
  server.use(...makeApiHandlers({ events: [event, makeEvent({ id: 'second', eventCode: 'OTHER', name: 'Other event' })] }))
  const { user } = renderApp({ path: routes.events })
  await user.click(await screen.findByRole('button', { name: 'Search & Filter Events' }))
  await user.type(screen.getByRole('searchbox', { name: 'Search events' }), event.eventCode.toLowerCase())
  expect(screen.getByRole('button', { name: /Search & Filter Events.*1/i })).toBeVisible()
  expect(await screen.findByRole('heading', { name: event.name })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Other event' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Log in to book' }))
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
})

it('shows the correct navigation for an admin and filters a user’s previously booked events', async () => {
  const { unmount } = renderApp({ path: routes.events, user: adminUser })
  const nav = screen.getByRole('navigation', { name: 'Main navigation' })
  expect(await within(nav).findByRole('link', { name: 'Manage Events' })).toBeVisible()
  expect(within(nav).queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument()
  unmount()

  invalidateEventQueries()
  server.use(...makeApiHandlers({ events: [makeEvent(), makeEvent({ id: 'second', name: 'Other event' })], bookings: [makeBooking()] }))
  const { user } = renderApp({ path: routes.events, user: regularUser })
  await user.click(await screen.findByRole('button', { name: 'Previously Booked 1' }))
  expect(await screen.findByRole('heading', { name: makeEvent().name })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Other event' })).not.toBeInTheDocument()
})

it('rejects quantities above inventory and updates seats after booking', async () => {
  invalidateEventQueries()
  server.use(...makeApiHandlers({ events: [makeEvent({ availableSeats: 2 })] }))
  const { user } = renderApp({ path: routes.events, user: regularUser })
  await user.click(await screen.findByRole('button', { name: 'Book tickets' }))
  const dialog = within(await screen.findByRole('dialog', { name: 'Book tickets' }))
  const quantity = dialog.getByRole('spinbutton', { name: 'Tickets' })
  await user.clear(quantity)
  await user.type(quantity, '3')
  await user.click(dialog.getByRole('button', { name: 'Confirm booking' }))
  expect(await dialog.findByRole('alert')).toHaveTextContent(/only 2 seats/i)
  await user.clear(quantity)
  await user.type(quantity, '2')
  await user.click(dialog.getByRole('button', { name: 'Confirm booking' }))
  expect(await screen.findByRole('button', { name: 'Sold Out' })).toBeDisabled()
})

it('disables confirmation when an event starts while the booking dialog is open', async () => {
  const event = makeEvent()
  const startsAt = Date.parse(event.date)
  const { rerender, user } = renderWithProviders(<BookTicketsForm event={event} now={startsAt - 1} />)
  await user.click(screen.getByRole('button', { name: 'Book tickets' }))
  const dialog = within(await screen.findByRole('dialog', { name: 'Book tickets' }))
  expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeEnabled()

  rerender(<BookTicketsForm event={event} now={startsAt} />)

  expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeDisabled()
  expect(dialog.getByRole('alert')).toHaveTextContent('This event has already started.')
})

it('keeps the edit dialog open and shows the API error when saving an event fails', async () => {
  invalidateEventQueries()
  const event = makeEvent()
  server.use(http.put(`${testApiUrl}/events/${event.id}`, async ({ request }) => {
    expect(await request.json()).toEqual({ name: 'Updated event' })
    return HttpResponse.json({ error: 'Unable to save the event' }, { status: 500 })
  }))
  const { user } = renderApp({ path: routes.adminEvents, user: adminUser })
  await user.click(await screen.findByRole('button', { name: 'Edit event' }))
  const editor = within(await screen.findByRole('dialog', { name: 'Edit event' }))
  const name = editor.getByRole('textbox', { name: 'Event name' })
  await user.clear(name)
  await user.type(name, 'Updated event')
  await user.click(editor.getByRole('button', { name: 'Save changes' }))
  expect(await editor.findByRole('alert')).toHaveTextContent('The service is temporarily unavailable. Please try again.')
})
