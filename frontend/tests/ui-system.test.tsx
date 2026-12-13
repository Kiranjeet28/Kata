// @vitest-environment jsdom

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ComponentType, ReactNode } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import ts from 'typescript'
import { afterEach, describe, expect, it, vi } from 'vitest'

const modules = import.meta.glob('../src/**/*.{ts,tsx}')
const raw = import.meta.glob<string>('../src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const sourceDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')

const palette = ['primary', 'secondary', 'surface', 'background', 'text', 'border', 'success', 'warning', 'error', 'info']
const typeRoles = ['h1', 'h2', 'h3', 'h4', 'body', 'caption', 'label']
const spacingRoles = ['xs', 'sm', 'md', 'lg', 'xl']
const breakpoints = { sm: 40, md: 48, lg: 64, xl: 80 }

function readSource(path: string) {
  if (path.endsWith('.css')) return readFileSync(join(sourceDir, path), 'utf8')
  const content = raw['../src/' + path]
  expect(content, 'Expected source file ' + path).toBeTypeOf('string')
  return content
}

function tokenValue(css: string, token: string) {
  const values = [...css.matchAll(new RegExp('--' + token + '\\s*:\\s*([^;{}]+);', 'g'))]
  expect(values, 'Expected exactly one default definition for --' + token).toHaveLength(1)
  return values[0][1].trim()
}

function themeConsumers() {
  return Object.entries(raw)
    .filter(([path]) => path.endsWith('.tsx'))
    .map(([, content]) => content)
    .concat(readSource('index.css'))
    .join('\n')
}

type ButtonProps = {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'outline' | 'destructive'
  disabled?: boolean
  loading?: boolean
  onClick?(): void
}

type InputProps = { id: string; name: string; label: string; error?: string; required?: boolean }
type Item = { id: string; name: string; count: number }
type TableProps = { caption: string; columns: Array<{ key: 'name' | 'count'; heading: string }>; rows: Item[] }
type FeedbackProps = { kind: 'loading' | 'error' | 'success' | 'empty'; message: string; action?: ReactNode }

type UI = {
  Button: ComponentType<ButtonProps>
  Input: ComponentType<InputProps>
  Card: ComponentType<{ title: string; children: ReactNode }>
  Dialog: ComponentType<{ title: string; open: boolean; onClose(): void; children: ReactNode }>
  DataTable: ComponentType<TableProps>
  Feedback: ComponentType<FeedbackProps>
}

async function loadUI() {
  const registry = modules['../src/components/ui/index.ts']
  expect(registry, 'Expected shared UI exports from components/ui/index.ts').toBeTypeOf('function')
  return await registry() as UI
}

afterEach(cleanup)

describe('central theme and layout standards', () => {
  it('defines the brand, surface, text, border, and semantic colors in one theme', () => {
    const theme = readSource('styles/theme.css')
    const entry = readSource('index.css')

    expect(entry).toMatch(/@import\s+['"]\.\/styles\/theme\.css['"]/)
    for (const role of palette) expect(tokenValue(theme, 'color-' + role)).not.toBe('')
    expect(tokenValue(theme, 'color-primary')).not.toBe(tokenValue(theme, 'color-secondary'))
    expect(tokenValue(theme, 'color-text')).not.toBe(tokenValue(theme, 'color-background'))
  })

  it('defines heading, body, caption, and label scales and uses them in shared styles', () => {
    const theme = readSource('styles/theme.css')
    const styles = themeConsumers()
    expect(tokenValue(theme, 'font-sans')).not.toBe('')
    for (const role of typeRoles) {
      expect(tokenValue(theme, 'text-' + role)).toMatch(/\b(?:rem|em|px)\b|(?:rem|em|px)$|^clamp\(/)
      expect(styles).toMatch(new RegExp('var\\(--text-' + role + '\\)|\\btext-' + role + '\\b'))
    }
  })

  it('shares one increasing spacing scale and bounds both page and form content', () => {
    const theme = readSource('styles/theme.css')
    const styles = themeConsumers()
    const spacing = spacingRoles.map((size) => tokenValue(theme, 'space-' + size))

    expect(spacing.every((value) => /^\d*\.?\d+rem$/.test(value))).toBe(true)
    for (let index = 1; index < spacing.length; index++) {
      expect(parseFloat(spacing[index])).toBeGreaterThan(parseFloat(spacing[index - 1]))
    }
    expect(parseFloat(tokenValue(theme, 'container-page'))).toBeGreaterThan(parseFloat(tokenValue(theme, 'container-form')))
    expect(styles).toMatch(/var\(--container-page\)|\bmax-w-page\b/)
    expect(styles).toMatch(/var\(--container-form\)|\bmax-w-form\b/)
    expect(styles).toMatch(/var\(--space-(?:sm|md|lg)\)/)
  })

  it('defines the four mobile-first breakpoints in ascending order', () => {
    const theme = readSource('styles/theme.css')
    for (const [name, rem] of Object.entries(breakpoints)) {
      expect(tokenValue(theme, 'breakpoint-' + name)).toBe(rem + 'rem')
    }
  })

  it('connects the app router to the lazy registry', () => {
    const router = readSource('routes/AppRouter.tsx')
    expect(router).toMatch(/from\s+['"]\.\/routeRegistry['"]/)
    expect(router).toMatch(/\blazy\s*\(/)
    expect(router).toMatch(/\bSuspense\b/)
  })
})

describe('shared controls and feedback', () => {
  it('styles the four button variants through the same primitive', async () => {
    const { Button } = await loadUI()
    const labels = ['primary', 'secondary', 'outline', 'destructive'] as const
    render(<>{labels.map((variant) => <Button key={variant} variant={variant}>{variant}</Button>)}</>)

    const buttons = labels.map((label) => screen.getByRole('button', { name: label }) as HTMLButtonElement)
    expect(buttons.every((button) => button.tagName === 'BUTTON' && button.type === 'button')).toBe(true)
    const styleHooks = buttons.map((button) => button.dataset.variant ?? button.className)
    expect(styleHooks.every(Boolean)).toBe(true)
    expect(new Set(styleHooks).size).toBe(labels.length)
  })

  it('keeps disabled and loading buttons from activating and names the busy control', async () => {
    const { Button } = await loadUI()
    const onClick = vi.fn()
    render(
      <>
        <Button disabled onClick={onClick}>Unavailable</Button>
        <Button loading onClick={onClick}>Save event</Button>
      </>,
    )

    const disabled = screen.getByRole('button', { name: 'Unavailable' }) as HTMLButtonElement
    const loading = screen.getByRole('button', { name: /save event/i }) as HTMLButtonElement
    expect(disabled.disabled).toBe(true)
    expect(loading.disabled).toBe(true)
    expect(loading.getAttribute('aria-busy')).toBe('true')
    fireEvent.click(disabled)
    fireEvent.click(loading)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('associates labels and validation messages with the shared input', async () => {
    const { Input } = await loadUI()
    const { rerender } = render(<Input id="event-name" name="name" label="Event name" required />)
    const input = screen.getByRole('textbox', { name: 'Event name' }) as HTMLInputElement
    expect(input.required).toBe(true)
    expect(Array.from(input.labels ?? []).map((label) => label.htmlFor)).toContain(input.id)
    expect(input.getAttribute('aria-invalid')).not.toBe('true')

    rerender(<Input id="event-name" name="name" label="Event name" required error="Enter an event name" />)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    const error = screen.getByText('Enter an event name')
    expect(error.id).not.toBe('')
    expect(input.getAttribute('aria-describedby')?.split(/\s+/)).toContain(error.id)
  })

  it('renders a titled card with caller-supplied content and action', async () => {
    const { Card, Button } = await loadUI()
    const onClick = vi.fn()
    render(<Card title="Event details"><p>Riverside Hall</p><Button onClick={onClick}>View details</Button></Card>)
    const card = screen.getByRole('article')
    expect(within(card).getByRole('heading', { name: 'Event details' })).toBeTruthy()
    expect(within(card).getByText('Riverside Hall')).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'View details' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('names the dialog, exposes its modal role, and lets users close it', async () => {
    const { Dialog } = await loadUI()
    const onClose = vi.fn()
    render(<Dialog title="Cancel booking" open onClose={onClose}><p>This returns the tickets to the event.</p></Dialog>)
    const dialog = screen.getByRole('dialog', { name: 'Cancel booking' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(within(dialog).getByText(/returns the tickets/i)).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: /^close/i }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('gives its responsive table a caption, scoped headers, and meaningful row values', async () => {
    const { DataTable } = await loadUI()
    render(
      <DataTable
        caption="Event bookings"
        columns={[{ key: 'name', heading: 'Event' }, { key: 'count', heading: 'Tickets' }]}
        rows={[{ id: 'booking-1', name: 'Late Night Jazz', count: 2 }]}
      />,
    )
    const table = screen.getByRole('table', { name: 'Event bookings' })
    expect(table.querySelector('caption')?.textContent).toBe('Event bookings')
    expect(within(table).getByRole('columnheader', { name: 'Event' }).getAttribute('scope')).toBe('col')
    expect(within(table).getByRole('row', { name: /late night jazz 2/i })).toBeTruthy()
  })

  it.each([
    ['loading', 'status', 'Loading events'],
    ['error', 'alert', 'Request failed'],
    ['success', 'status', 'Booking confirmed'],
  ] as const)('announces %s feedback with an accessible role', async (kind, role, message) => {
    const { Feedback } = await loadUI()
    render(<Feedback kind={kind} message={message} />)
    const announcement = screen.getByRole(role)
    expect(announcement.textContent).toContain(message)
    if (role === 'status') expect(announcement.getAttribute('aria-live')).toBe('polite')
    if (kind === 'loading') expect(announcement.querySelector('[aria-hidden="true"]')).toBeTruthy()
  })

  it('lets an empty state present a shared action', async () => {
    const { Button, Feedback } = await loadUI()
    const refresh = vi.fn()
    render(<Feedback kind="empty" message="No events found" action={<Button onClick={refresh}>Refresh events</Button>} />)
    expect(screen.getByText('No events found')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh events' }))
    expect(refresh).toHaveBeenCalledOnce()
  })
})

describe('shared design-system usage', () => {
  it('uses the same primitive exports in multiple feature modules', () => {
    const counts = new Map<string, Set<string>>()

    for (const [path, code] of Object.entries(raw)) {
      if (!/^\.\.\/src\/(?:pages|components)\/.*\.tsx$/.test(path) || path.includes('/components/ui/')) continue
      const file = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

      for (const statement of file.statements) {
        if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
        if (!/(?:^|\/)ui(?:\/index(?:\.ts)?)?$/.test(statement.moduleSpecifier.text)) continue
        const bindings = statement.importClause?.namedBindings
        if (!bindings || !ts.isNamedImports(bindings)) continue

        for (const binding of bindings.elements) {
          const name = (binding.propertyName ?? binding.name).text
          const consumers = counts.get(name) ?? new Set<string>()
          consumers.add(path)
          counts.set(name, consumers)
        }
      }
    }

    for (const name of ['Button', 'Input', 'Card', 'Dialog']) {
      expect(counts.get(name)?.size ?? 0, name + ' should be composed by at least two feature modules').toBeGreaterThanOrEqual(2)
    }
    expect(counts.get('DataTable')?.size ?? 0, 'DataTable should remain used for tabular booking data').toBeGreaterThanOrEqual(1)
  })
})
