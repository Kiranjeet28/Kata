import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { makeBooking, regularUser } from '../tests/fixtures'
import { browserEvents, mockApi } from './fixtures/api'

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
    await expect(cards).toHaveCount(browserEvents.length)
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
  const navigation = page.getByRole('navigation', { name: /main navigation/i })
  await expect(navigation.getByRole('link', { name: /^events$/i })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toBeFocused()
})

test('contains keyboard focus in the booking dialog and restores focus on Escape', async ({ page }) => {
  await mockApi(page, { user: regularUser })
  await page.goto('/events')

  const firstEvent = page.getByRole('article').filter({ has: page.getByRole('heading', { name: browserEvents[0].name }) })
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
  await mockApi(page, { user: regularUser, bookings: [makeBooking()] })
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
