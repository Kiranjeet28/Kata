import { useState } from 'react'
import type { FormEvent } from 'react'
import { demoAccounts } from '../config/app'
import type { LoginInput } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { Button, ErrorMessage, Form, Input } from './ui'

type Props = {
  action: string
  registration?: boolean
  onSubmit(input: LoginInput): Promise<void>
}

export function CredentialsForm({ action, registration = false, onSubmit }: Props) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [credentials, setCredentials] = useState<LoginInput>({ email: '', password: '' })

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
    <Form pending={submitting} onSubmit={submit}>
      <Input label="Email" type="email" name="email" autoComplete="email" required value={credentials.email} onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} />
      <Input label="Password" type="password" name="password" autoComplete={registration ? 'new-password' : 'current-password'} minLength={registration ? 8 : undefined} required value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} />
      {error && <ErrorMessage error={error} variant="inline" />}
      <Button type="submit" loading={submitting}>{action}</Button>
      {!registration && <div className="grid gap-2 border-t border-border pt-4">
        <p className="text-caption font-semibold text-muted">Quick-fill demo credentials</p>
        <div className="flex flex-wrap gap-2">
          {demoAccounts.map(({ label, email, password }) => <Button key={label} variant="outline" size="sm" onClick={() => { setCredentials({ email, password }); setError('') }}>{label}</Button>)}
        </div>
      </div>}
    </Form>
  )
}
