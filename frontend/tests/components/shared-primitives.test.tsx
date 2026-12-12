import type { ComponentType, FormEvent, ReactNode } from 'react'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

type Props = { children?: ReactNode }
type Shared = {
  Button: ComponentType<Props & { variant?: string; size?: string; loading?: boolean; disabled?: boolean; asChild?: boolean; onClick?(): void }>
  Input: ComponentType<{ name: string; label: string; error?: string; helperText?: string; startAddon?: ReactNode; endAddon?: ReactNode; 'aria-describedby'?: string }>
  Select: ComponentType<{ name: string; label: string; options: Array<{ label: string; value: string; disabled?: boolean }>; placeholder?: string; helperText?: string; error?: string; disabled?: boolean }>
  Form: ComponentType<Props & { pending?: boolean; onSubmit(event: FormEvent<HTMLFormElement>): void; 'aria-label'?: string }>
  FormField: ComponentType<{ id: string; label: string; helperText?: string; error?: string; children(field: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }): ReactNode }>
  Card: ComponentType<Props>
  CardHeader: ComponentType<Props>
  CardContent: ComponentType<Props>
  CardFooter: ComponentType<Props>
  Dialog: ComponentType<Props & { title: string; open: boolean; onClose(): void }>
  ConfirmationDialog: ComponentType<{ title: string; description: string; open: boolean; pending?: boolean; confirmLabel?: string; cancelLabel?: string; onConfirm(): void; onCancel(): void }>
  Spinner: ComponentType<{ label?: string }>
  Skeleton: ComponentType<{ variant: 'inline' | 'card' | 'table' | 'page' }>
  LoadingState: ComponentType<{ message: string; variant?: 'inline' | 'card' | 'table' | 'page' }>
  ErrorMessage: ComponentType<{ error: unknown; variant?: 'inline' | 'banner'; onRetry?(): void }>
  SuccessNotification: ComponentType<{ message: string; onDismiss?(): void }>
  EmptyState: ComponentType<{ title: string; description?: string; icon?: ReactNode; action?: ReactNode }>
}

async function getComponents<K extends keyof Shared>(...keys: K[]): Promise<Pick<Shared, K>> {
  const shared = await import('../../src/components/ui') as unknown as Shared
  for (const key of keys) expect(shared[key], 'Expected shared export ' + key).toBeDefined()
  return shared
}

describe('shared button and field controls', () => {
  it.each(['sm', 'md', 'lg', 'icon'])('supports the ghost variant at size %s', async (size) => {
    const { Button } = await getComponents('Button')
    render(<Button variant="ghost" size={size}>View event</Button>)
    const button = screen.getByRole('button', { name: 'View event' })
    expect(button).toHaveAttribute('data-variant', 'ghost')
    expect(button).toHaveAttribute('data-size', size)
    expect(button).toHaveAttribute('type', 'button')
  })

  it('styles a child link without nesting an interactive button', async () => {
    const { Button } = await getComponents('Button')
    render(<Button asChild variant="ghost"><a href="/events">Browse events</a></Button>)
    const link = screen.getByRole('link', { name: 'Browse events' })
    expect(link).toHaveAttribute('data-variant', 'ghost')
    expect(link).toHaveAttribute('href', '/events')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('suppresses activation for a loading child link and keeps its accessible name', async () => {
    const { Button } = await getComponents('Button')
    const click = vi.fn()
    const user = userEvent.setup()
    render(<Button asChild loading><a href="#event" onClick={click}>Open event</a></Button>)
    const link = screen.getByRole('link', { name: 'Open event' })
    expect(link).toHaveAttribute('aria-disabled', 'true')
    expect(link).toHaveAttribute('aria-busy', 'true')
    await user.click(link)
    expect(click).not.toHaveBeenCalled()
    expect(location.hash).toBe('')
  })

  it('keeps existing descriptions, helper text, and errors associated with an adorned input', async () => {
    const { Input } = await getComponents('Input')
    render(
      <>
        <p id="external-description">In local currency</p>
        <Input
          name="price"
          label="Price"
          helperText="Use a whole number"
          error="Enter a price"
          startAddon={<span>$</span>}
          endAddon={<span>USD</span>}
          aria-describedby="external-description"
        />
      </>,
    )
    const input = screen.getByRole('textbox', { name: 'Price' })
    expect(input).toBeInvalid()
    expect(input).toHaveAccessibleDescription(/in local currency.*use a whole number.*enter a price/i)
    expect(screen.getByText('$')).toBeVisible()
    expect(screen.getByText('USD')).toBeVisible()
  })

  it('supports a labeled select with a placeholder, disabled options, errors, and keyboard focus', async () => {
    const { Select } = await getComponents('Select')
    const user = userEvent.setup()
    const options = [{ label: 'Arts', value: 'arts' }, { label: 'Sport', value: 'sport', disabled: true }]
    const { rerender } = render(<Select name="category" label="Category" placeholder="Choose a category" helperText="Select one" error="Choose a category" options={options} />)
    const select = screen.getByRole('combobox', { name: 'Category' })
    expect(select).toHaveValue('')
    expect(select).toHaveAccessibleDescription(/select one.*choose a category/i)
    expect(select).toBeInvalid()
    expect(screen.getByRole('option', { name: 'Sport' })).toBeDisabled()
    await user.tab()
    expect(select).toHaveFocus()
    await user.selectOptions(select, 'arts')
    expect(select).toHaveValue('arts')

    rerender(<Select name="category" label="Category" options={options} disabled />)
    expect(screen.getByRole('combobox', { name: 'Category' })).toBeDisabled()
  })

  it('connects a custom field to shared validation and prevents duplicate form submissions', async () => {
    const { Form, FormField } = await getComponents('Form', 'FormField')
    const submit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault())
    const renderForm = (pending: boolean) => (
      <Form aria-label="Event form" pending={pending} onSubmit={submit}>
        <FormField id="notes" label="Notes" helperText="Keep it short" error="Notes are required">
          {(field) => <textarea {...field} />}
        </FormField>
        <button type="submit">Save</button>
      </Form>
    )
    const { rerender } = render(renderForm(false))
    const form = screen.getByRole('form', { name: 'Event form' })
    expect(screen.getByLabelText('Notes')).toHaveAccessibleDescription(/keep it short.*notes are required/i)
    expect(screen.getByLabelText('Notes')).toBeInvalid()
    fireEvent.submit(form)
    expect(submit).toHaveBeenCalledOnce()

    rerender(renderForm(true))
    expect(form).toHaveAttribute('aria-busy', 'true')
    fireEvent.submit(form)
    expect(submit).toHaveBeenCalledOnce()
  })
})

describe('shared cards and dialogs', () => {
  it('composes a card with separate header, body, and footer', async () => {
    const { Card, CardHeader, CardContent, CardFooter } = await getComponents('Card', 'CardHeader', 'CardContent', 'CardFooter')
    render(
      <Card>
        <CardHeader><h2>Event tickets</h2></CardHeader>
        <CardContent><p>Two tickets remaining</p></CardContent>
        <CardFooter><a href="/events">View event</a></CardFooter>
      </Card>,
    )
    const card = screen.getByRole('article')
    expect(card.querySelector('header')).toContainElement(within(card).getByRole('heading', { name: 'Event tickets' }))
    expect(within(card).getByText('Two tickets remaining')).toBeVisible()
    expect(card.querySelector('footer')).toContainElement(within(card).getByRole('link', { name: 'View event' }))
  })

  it('opens a named modal, traps keyboard focus, and restores focus on Escape', async () => {
    const { Dialog } = await getComponents('Dialog')
    function Example() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>Open details</button>
          <Dialog title="Event details" open={open} onClose={() => setOpen(false)}>
            <button>Last action</button>
            <button hidden>Hidden action</button>
          </Dialog>
        </>
      )
    }
    const user = userEvent.setup()
    render(<Example />)
    const open = screen.getByRole('button', { name: 'Open details' })
    await user.click(open)
    const dialog = screen.getByRole('dialog', { name: 'Event details' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(within(dialog).getByRole('button', { name: /close/i })).toHaveFocus()
    await user.tab({ shift: true })
    expect(within(dialog).getByRole('button', { name: 'Last action' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(open).toHaveFocus()
  })

  it('describes the destructive action and locks confirmation and dismissal while it is pending', async () => {
    const { ConfirmationDialog } = await getComponents('ConfirmationDialog')
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    const user = userEvent.setup()
    const props = { open: true, title: 'Remove event', description: 'This releases all reserved places.', confirmLabel: 'Remove', cancelLabel: 'Keep event', onConfirm, onCancel }
    const { rerender } = render(<ConfirmationDialog {...props} />)
    const dialog = screen.getByRole('dialog', { name: 'Remove event' })
    expect(dialog).toHaveAccessibleDescription('This releases all reserved places.')
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }))
    await user.click(within(dialog).getByRole('button', { name: 'Keep event' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onCancel).toHaveBeenCalledOnce()

    rerender(<ConfirmationDialog {...props} pending />)
    expect(within(dialog).getByRole('button', { name: 'Remove' })).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Keep event' })).toBeDisabled()
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledOnce()
  })
})

describe('shared feedback', () => {
  it.each(['inline', 'card', 'table', 'page'] as const)('announces one loading state with the %s skeleton style', async (variant) => {
    const { LoadingState } = await getComponents('LoadingState')
    render(<LoadingState message="Loading events" variant={variant} />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Loading events')
    expect(screen.getByText('Loading events').closest('[data-loading]')).toHaveAttribute('data-loading', variant)
  })

  it('uses a named spinner when standalone and keeps skeleton placeholders out of announcements', async () => {
    const { Spinner, Skeleton } = await getComponents('Spinner', 'Skeleton')
    const { container } = render(<><Spinner label="Saving event" /><Skeleton variant="table" /></>)
    expect(screen.getByRole('status')).toHaveAccessibleName('Saving event')
    expect(container.querySelector('[data-skeleton="table"]')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it.each(['inline', 'banner'] as const)('normalizes an error in the %s alert and supports retry', async (variant) => {
    const { ErrorMessage } = await getComponents('ErrorMessage')
    const retry = vi.fn()
    render(<ErrorMessage error={{ message: 'Events could not load', status: 503 }} variant={variant} onRetry={retry} />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Events could not load')
    expect(alert).toHaveAttribute('data-variant', variant)
    await userEvent.setup().click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(retry).toHaveBeenCalledOnce()
  })

  it('announces a success politely and supplies a named dismissal control', async () => {
    const { SuccessNotification } = await getComponents('SuccessNotification')
    const dismiss = vi.fn()
    render(<SuccessNotification message="Event saved" onDismiss={dismiss} />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Event saved')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(dismiss).toHaveBeenCalledOnce()
  })

  it('renders an empty-state title, explanation, decorative icon, and action', async () => {
    const { EmptyState } = await getComponents('EmptyState')
    render(<EmptyState title="No bookings" description="Find your next event." icon={<span>Icon</span>} action={<a href="/events">Browse events</a>} />)
    const region = screen.getByRole('region', { name: 'No bookings' })
    expect(within(region).getByRole('heading', { name: 'No bookings' })).toBeVisible()
    expect(within(region).getByText('Find your next event.')).toBeVisible()
    expect(within(region).getByText('Icon').closest('[aria-hidden]')).toHaveAttribute('aria-hidden', 'true')
    expect(within(region).getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/events')
  })
})
