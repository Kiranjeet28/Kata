import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Input } from '../../src/components/ui'
import { renderWithProviders } from '../render'

it('associates an error with its input while a user can still edit the field', async () => {
  const { user } = renderWithProviders(<Input name="event-name" label="Event name" error="Use a distinct event name" />)
  const input = screen.getByRole('textbox', { name: 'Event name' })

  expect(input).toBeInvalid()
  expect(input).toHaveAccessibleDescription('Use a distinct event name')
  await user.type(input, 'Evening Jazz')
  expect(input).toHaveValue('Evening Jazz')
})
