import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { routes } from '../../src/config/app'
import { adminUser, makeBooking, makeEvent, regularUser } from '../fixtures'
import { makeApiHandlers } from '../mocks/handlers'
import { server } from '../mocks/server'
import { renderApp } from '../render'

it('lets guests filter by event code and prompts sign-in from the matched ticket', async () => {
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

  server.use(...makeApiHandlers({ events: [makeEvent(), makeEvent({ id: 'second', name: 'Other event' })], bookings: [makeBooking()] }))
  const { user } = renderApp({ path: routes.events, user: regularUser })
  await user.click(await screen.findByRole('button', { name: 'Previously Booked' }))
  expect(await screen.findByRole('heading', { name: makeEvent().name })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Other event' })).not.toBeInTheDocument()
})

it('rejects quantities above inventory and updates seats after booking', async () => {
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
