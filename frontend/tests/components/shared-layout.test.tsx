import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ErrorBoundary } from '../../src/components/ErrorBoundary'
import { adminUser, regularUser } from '../fixtures'
import { renderApp } from '../render'

describe('shared site layout', () => {
  it('provides distinct header and footer navigation around the active page', async () => {
    renderApp({ path: '/events' })
    const main = screen.getByRole('main')
    await within(main).findByRole('heading', { name: 'Upcoming events' })

    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'Event Ticket Booking System' })).toHaveAttribute('href', '/')
    expect(within(header).getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#' + main.id)
    const footerLinks = within(screen.getByRole('contentinfo')).getByRole('navigation', { name: 'Footer navigation' })
    expect(within(footerLinks).getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/events')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it.each([
    { user: regularUser, canOpenAdmin: false },
    { user: adminUser, canOpenAdmin: true },
  ])('provides role-aware navigation for $user.role', async ({ user, canOpenAdmin }) => {
    renderApp({ path: '/events', user })
    const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(await within(navigation).findByRole('button', { name: 'Log out' })).toBeInTheDocument()
    expect(Boolean(within(navigation).queryByRole('link', { name: 'My Bookings' }))).toBe(!canOpenAdmin)
    expect(Boolean(within(navigation).queryByRole('link', { name: 'Manage Events' }))).toBe(canOpenAdmin)
  })

  it('closes the mobile navigation on Escape and returns keyboard focus to the toggle', async () => {
    const { user } = renderApp({ path: '/events' })
    await screen.findByRole('heading', { name: 'Upcoming events' })
    const toggle = screen.getByRole('button', { name: 'Menu' })
    const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(toggle).toHaveAttribute('aria-controls', navigation.id)

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await user.tab()
    expect(within(navigation).getByRole('link', { name: 'Events' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })

  it('closes mobile navigation after following a link and moves focus to the new page', async () => {
    const { user } = renderApp({ path: '/events' })
    await screen.findByRole('heading', { name: 'Upcoming events' })
    const toggle = screen.getByRole('button', { name: 'Menu' })
    await user.click(toggle)
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeVisible()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('offers a public recovery action on a dedicated 404 page', async () => {
    const { user } = renderApp({ path: '/missing-page' })
    const main = screen.getByRole('main')
    expect(await within(main).findByRole('heading', { name: /404.*page not found/i })).toBeVisible()
    const link = within(main).getByRole('link', { name: 'Browse events' })
    await user.click(link)
    expect(await within(main).findByRole('heading', { name: 'Upcoming events' })).toBeVisible()
  })

  it('offers a personal bookings link in the signed-in 404 view', async () => {
    renderApp({ path: '/missing-page', user: regularUser })
    const main = screen.getByRole('main')
    expect(await within(main).findByRole('link', { name: 'My bookings' })).toHaveAttribute('href', '/bookings')
  })
})

it('recovers from a transient render failure without reloading or showing raw error details', async () => {
  let fails = true
  function FailingContent() {
    if (fails) throw new Error('private diagnostic')
    return <h2>Recovered content</h2>
  }

  const user = userEvent.setup()
  render(<ErrorBoundary><FailingContent /></ErrorBoundary>, { onCaughtError: () => {} })
  const fallback = screen.getByRole('alert')
  expect(fallback).toHaveTextContent('Something went wrong')
  expect(fallback).not.toHaveTextContent('private diagnostic')
  fails = false
  await user.click(within(fallback).getByRole('button', { name: 'Try again' }))
  expect(screen.getByRole('heading', { name: 'Recovered content' })).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
