import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { http, HttpResponse } from 'msw'
import { adminUser, credentials, regularUser } from '../tests/fixtures'
import { browserApi, browserEvents, mockApi } from './fixtures/api'

test('a guest can sign in, book tickets, reload, and cancel their booking', async ({ page }) => {
  await mockApi(page)
  await page.goto('/bookings')
  await expect(page).toHaveURL(/\/login$/)

  const login = credentials(regularUser)
  await page.getByLabel('Email').fill(login.email)
  await page.getByLabel('Password').fill(login.password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/bookings$/)
  await expect(page.getByText('You have no bookings yet.')).toBeVisible()

  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await navigation.getByRole('link', { name: 'Events', exact: true }).click()
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: browserEvents[0].name }) })
  await card.getByRole('button', { name: 'Book tickets' }).click()
  const purchase = page.getByRole('dialog', { name: 'Book tickets' })
  await purchase.getByRole('spinbutton', { name: 'Tickets' }).fill('2')
  await purchase.getByRole('button', { name: 'Confirm booking' }).click()
  await expect(card.getByText('Booking confirmed.')).toBeVisible()

  await navigation.getByRole('link', { name: 'My bookings' }).click()
  await page.reload()
  const table = page.getByRole('table', { name: 'My bookings' })
  const booking = table.getByRole('row').filter({ has: page.getByRole('cell', { name: 'confirmed', exact: true }) })
  await expect(booking.getByRole('cell', { name: '2', exact: true })).toBeVisible()
  await booking.getByRole('button', { name: 'Cancel booking' }).click()
  await page.getByRole('dialog', { name: 'Cancel booking' }).getByRole('button', { name: 'Confirm cancellation' }).click()
  await expect(table.getByRole('cell', { name: 'cancelled', exact: true })).toBeVisible()

  await navigation.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login$/)
})

test('a regular user cannot see admin navigation or enter a direct admin URL', async ({ page }) => {
  await mockApi(page, { user: regularUser })
  await page.goto('/admin/events')

  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Manage Events', exact: true })).toHaveCount(0)
})

test('an admin can reach event management through the main navigation', async ({ page }) => {
  await mockApi(page, { user: adminUser })
  await page.goto('/events')
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Manage Events', exact: true }).click()

  await expect(page.getByRole('table', { name: 'Manage events' })).toBeVisible()
  await page.getByRole('button', { name: 'Add Event' }).click()
  await expect(page.getByRole('dialog', { name: 'Add Event' })).toBeVisible()
})

test('a failed catalog request shows its error and recovers on retry', async ({ page }) => {
  let attempts = 0
  const failOnce = http.get(browserApi + '/events', () => {
    if (++attempts === 1) return HttpResponse.json({ error: 'Events are temporarily unavailable' }, { status: 503 })
  })
  await mockApi(page, { overrides: [failOnce] })
  await page.goto('/events')

  await expect(page.getByRole('alert')).toContainText('Events are temporarily unavailable')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: browserEvents[0].name })).toBeVisible()
})

test('the event catalog has no violations from the axe WCAG A and AA rules checked', async ({ page }) => {
  await mockApi(page)
  await page.goto('/events')
  await expect(page.getByRole('heading', { name: browserEvents[0].name })).toBeVisible()

  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(scan.violations).toEqual([])
})
