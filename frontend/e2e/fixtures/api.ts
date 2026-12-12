import type { Page } from '@playwright/test'
import { getResponse } from 'msw'
import type { RequestHandler } from 'msw'
import type { Booking, Event, User } from '../../src/types/api'
import { makeEvent, tokenFor } from '../../tests/fixtures'
import { makeApiHandlers } from '../../tests/mocks/handlers'

export const browserApi = '*/api'
export const browserEvents = [
  makeEvent(),
  makeEvent({ id: 'event-2', name: 'Noon Film Club' }),
  makeEvent({ id: 'event-3', name: 'Sunday Strings' }),
]

type Options = { user?: User; events?: Event[]; bookings?: Booking[]; overrides?: RequestHandler[] }

export async function mockApi(page: Page, { user, events = browserEvents, bookings, overrides = [] }: Options = {}) {
  if (user) {
    await page.addInitScript((accessToken) => localStorage.setItem('accessToken', accessToken), tokenFor(user))
  }

  const handlers = [...overrides, ...makeApiHandlers({ baseUrl: browserApi, events, bookings })]
  await page.route('**/api/**', async (route) => {
    const original = route.request()
    const request = new Request(original.url(), {
      method: original.method(),
      headers: await original.allHeaders(),
      body: original.postData() ?? undefined,
    })
    const response = await getResponse(handlers, request)
    if (!response) {
      await route.abort()
      throw new Error('Unhandled test API request ' + request.method + ' ' + new URL(request.url).pathname)
    }
    await route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    })
  })
}
