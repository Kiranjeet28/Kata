import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import type { LoginInput } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { StatusMessage } from './StatusMessage'

type Props = {
  action: string
  registration?: boolean
  onSubmit(input: LoginInput): Promise<void>
}

export function CredentialsForm({ action, registration = false, onSubmit }: Props) {
  const id = useId()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const form = new FormData(event.currentTarget)

    setSubmitting(true)
    setError('')
    try {
      await onSubmit({ email: String(form.get('email')).trim(), password: String(form.get('password')) })
    } catch (failure) {
      setError(normalizeApiError(failure).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-4">
      <label htmlFor={id + '-email'} className="grid gap-1 font-medium">
        Email
        <input className="field" id={id + '-email'} type="email" name="email" autoComplete="email" required />
      </label>
      <label htmlFor={id + '-password'} className="grid gap-1 font-medium">
        Password
        <input
          className="field"
          id={id + '-password'}
          type="password"
          name="password"
          autoComplete={registration ? 'new-password' : 'current-password'}
          minLength={registration ? 8 : undefined}
          required
        />
      </label>
      {error && <StatusMessage error>{error}</StatusMessage>}
      <button type="submit" className="button" disabled={submitting}>{submitting ? 'Submitting…' : action}</button>
    </form>
  )
}
