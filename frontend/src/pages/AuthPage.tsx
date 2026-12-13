import { useState } from 'react'
import { CredentialsForm } from '../components/CredentialsForm'
import { PageSection } from '../components/PageSection'
import { Feedback } from '../components/ui'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { getReturnPath, navigate } from '../routes/navigation'
import { RouteLink } from '../routes/RouteLink'
import type { LoginInput } from '../types/api'
import { normalizeApiError } from '../utils/errors'

export default function AuthPage({ registration = false }: { registration?: boolean }) {
  const { login, register, error } = useAuth()
  const [registered, setRegistered] = useState(false)
  const title = registration ? 'Register' : 'Log in'

  async function submit(input: LoginInput) {
    const next = getReturnPath() ?? routes.events
    if (registration) {
      await register(input)
      try {
        await login(input)
      } catch (failure) {
        const issue = normalizeApiError(failure)
        if (issue.status !== 401 && issue.status !== 400 && issue.status !== 403) throw failure
        setRegistered(true)
        return
      }
    } else {
      await login(input)
    }
    navigate(next, true)
  }

  return (
    <div className="form-panel rounded-xl border border-border bg-surface p-6">
      <PageSection title={title}>
        {error && !registration && <Feedback kind="error" message={error.message} />}
        {registered ? (
          <>
            <Feedback kind="success" message="Account created. Check your email to confirm your account before signing in." />
            <RouteLink to={routes.login}>Log in</RouteLink>
          </>
        ) : <CredentialsForm action={title} registration={registration} onSubmit={submit} />}
      </PageSection>
    </div>
  )
}
