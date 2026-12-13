import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../../src/config/app'
import { adminUser, makeEvent, testApiUrl } from '../fixtures'
import { server } from '../mocks/server'
import { renderApp } from '../render'

const event = makeEvent()
const eventUrl = `${testApiUrl}/events/${event.id}`

async function openManagement() {
  const { user } = renderApp({ path: routes.adminEvents, user: adminUser })
  await screen.findByRole('heading', { name: event.name })
  const title = screen.getByRole('heading', { name: event.name })
  const card = title.closest('li')
  if (!card) throw new Error('Expected an event card list item')
  return { user, row: within(card) }
}

describe('admin event management', () => {
  it('shows the event code and available seats alongside its management actions', async () => {
    const { row } = await openManagement()

    expect(row.getByText(event.eventCode)).toBeVisible()
    expect(row.getByLabelText(`${event.availableSeats} seats left`)).toBeVisible()
    expect(row.getByRole('button', { name: /edit event/i })).toBeEnabled()
    expect(row.getByRole('button', { name: /delete event/i })).toBeEnabled()
    expect(row.getByRole('button', { name: /add seats/i })).toBeEnabled()
  })

  it('prefills the edit form, saves a supported field, and refreshes the event row', async () => {
    const { user, row } = await openManagement()
    await user.click(row.getByRole('button', { name: /edit event/i }))

    const name = await screen.findByRole('textbox', { name: /event name/i })
    expect(name).toHaveValue(event.name)
    expect(screen.getByRole('textbox', { name: /venue/i })).toHaveValue(event.venue)
    await user.clear(name)
    await user.type(name, 'Evening Jazz Quartet')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByRole('heading', { name: 'Evening Jazz Quartet' })).toBeVisible()
  })

  it('keeps the event when deletion is dismissed and removes it after confirmation', async () => {
    const { user, row } = await openManagement()
    const remove = row.getByRole('button', { name: /delete event/i })
    await user.click(remove)
    const dialog = await screen.findByRole('dialog', { name: /delete event/i })
    await user.keyboard('{Escape}')
    expect(dialog).not.toBeInTheDocument()
    expect(row.getByRole('heading', { name: event.name })).toBeVisible()

    await user.click(remove)
    const confirmation = await screen.findByRole('dialog', { name: /delete event/i })
    await user.click(within(confirmation).getByRole('button', { name: /^(confirm deletion|delete event)$/i }))

    expect(await screen.findByText('No upcoming events.')).toBeVisible()
    expect(screen.queryByRole('cell', { name: event.name })).not.toBeInTheDocument()
  })

  it('uses the dedicated Add Seats endpoint and displays the updated seat count', async () => {
    let currentEvent = event
    const addSeats = vi.fn(async ({ request }: { request: Request }) => {
      expect(await request.json()).toEqual({ seats: 5 })
      currentEvent = { ...event, availableSeats: 25 }
      return HttpResponse.json({ event: currentEvent })
    })
    server.use(
      http.get(`${testApiUrl}/events`, () => HttpResponse.json({ events: [currentEvent] })),
      http.post(`${eventUrl}/add-seats`, addSeats),
    )
    const { user, row } = await openManagement()
    await user.click(row.getByRole('button', { name: /add seats/i }))

    const dialog = within(await screen.findByRole('dialog', { name: /add seats/i }))
    expect(dialog.getByText(/\b20\b/)).toBeVisible()
    await user.type(dialog.getByRole('spinbutton', { name: /additional seats/i }), '5')
    await user.click(dialog.getByRole('button', { name: /^add seats$/i }))

    expect(await row.findByLabelText('25 seats left')).toBeVisible()
    expect(addSeats).toHaveBeenCalledOnce()
  })
})
