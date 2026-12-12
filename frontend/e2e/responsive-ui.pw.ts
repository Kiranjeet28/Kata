import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const account = { id: 'user-id', email: 'person@example.com', role: 'USER' }
const events = ['Late Night Jazz', 'Noon Film Club', 'Sunday Strings'].map((name, index) => ({
  id: 'event-' + index,
  name,
  venue: 'Riverside Hall',
  category: 'Arts',
  date: '2099-07-14T19:00:00.000Z',
  price: 45,
}))
const booking = {
  id: 'booking-id',
  event_id: events[0].id,
  user_id: account.id,
  quantity: 2,
  total_price: 90,
  booking_date: '2026-12-13T07:00:00.000Z',
  status: 'confirmed',
}

async function mockApi(page: Page, authenticated = false) {
  if (authenticated) {
    const parts = [{ alg: 'HS256' }, {
      sub: account.id, role: account.role, exp: Math.floor(Date.now() / 1000) + 3600,
    }]
    const token = parts.map((part) => Buffer.from(JSON.stringify(part)).toString('base64url')).join('.') + '.fixture'
    await page.addInitScript((accessToken) => localStorage.setItem('accessToken', accessToken), token)
  }
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const key = request.method() + ' ' + path
    const responses: Record<string, object | undefined> = {
      'GET /api/events': { events },
      'GET /api/auth/user': authenticated ? { user: account } : undefined,
      'GET /api/bookings/me': authenticated ? { bookings: [booking] } : undefined,
    }
    const json = responses[key]
    await route.fulfill(json
      ? { json }
      : { status: 404, json: { error: 'Endpoint not defined in the browser fixture' } })
  })
}

async function dimensions(page: Page) {
  return page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    contentWidth: document.documentElement.scrollWidth,
  }))
}

for (const { device, width, columns } of [
  { device: 'mobile', width: 390, columns: 1 },
  { device: 'tablet', width: 820, columns: 2 },
  { device: 'desktop', width: 1440, columns: 3 },
]) {
  test('lays out the catalog at ' + device + ' width without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await mockApi(page)
    await page.goto('/events')

    const region = page.getByRole('region', { name: /upcoming events/i })
    const cards = region.getByRole('article')
    await expect(cards).toHaveCount(events.length)
    const leftEdges = await cards.evaluateAll((elements) =>
      elements.map((element) => Math.round(element.getBoundingClientRect().left)),
    )
    expect(new Set(leftEdges).size).toBe(columns)
    const layout = await dimensions(page)
    expect(layout.width).toBeGreaterThanOrEqual(width - 20)
    expect(layout.width).toBeLessThanOrEqual(width)
    expect(layout.contentWidth).toBeLessThanOrEqual(layout.width)
  })
}

test('opens mobile navigation with the keyboard and exposes its expanded state', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockApi(page)
  await page.goto('/events')

  const skipLink = page.getByRole('link', { name: /skip to content/i })
  await skipLink.waitFor({ state: 'attached' })
  await page.keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()

  const menu = page.getByRole('button', { name: /menu/i })
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('navigation', { name: /main navigation/i }).getByRole('link', { name: /^events$/i })).toBeFocused()
})

test('contains keyboard focus in the booking dialog and restores focus on Escape', async ({ page }) => {
  await mockApi(page, true)
  await page.goto('/events')

  const firstEvent = page.getByRole('article').filter({ has: page.getByRole('heading', { name: events[0].name }) })
  const trigger = firstEvent.getByRole('button', { name: /^book tickets$/i })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: /book tickets/i })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute('aria-modal', 'true')
  const activeInside = () => dialog.evaluate((element) => element.contains(document.activeElement))
  expect(await activeInside()).toBe(true)
  await page.keyboard.press('Shift+Tab')
  expect(await activeInside()).toBe(true)
  for (let index = 0; index < 6; index++) {
    await page.keyboard.press('Tab')
    expect(await activeInside()).toBe(true)
  }

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('keeps booking data and actions reachable on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockApi(page, true)
  await page.goto('/bookings')

  const table = page.getByRole('table', { name: /my bookings/i })
  await expect(table.getByRole('cell', { name: /^confirmed$/i })).toBeVisible()
  const action = table.getByRole('button', { name: /cancel booking/i })
  await action.focus()
  await expect(action).toBeFocused()
  await expect(action).toBeInViewport()
  const layout = await dimensions(page)
  expect(layout.contentWidth).toBeLessThanOrEqual(layout.width)
})
