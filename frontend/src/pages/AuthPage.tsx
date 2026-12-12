import { useState } from 'react'
import { CredentialsForm } from '../components/CredentialsForm'
import { StatusMessage } from '../components/StatusMessage'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { navigate } from '../routes/navigation'
import { RouteLink } from '../routes/RouteLink'
import type { LoginInput } from '../types/api'

export default function AuthPage({ registration = false }: { registration?: boolean }) {
  const { login, register, error } = useAuth()
  const [registered, setRegistered] = useState(false)
  const title = registration ? 'Register' : 'Log in'

  async function submit(input: LoginInput) {
    if (registration) {
      await register(input)
      setRegistered(true)
      return
    }
    await login(input)
    navigate(routes.events, true)
  }

  return (
    <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="page-title">{title}</h1>
      {error && !registration && <div className="mt-4"><StatusMessage error>{error.message}</StatusMessage></div>}
      {registered ? (
        <div className="mt-6 space-y-3">
          <StatusMessage>Account created. Check your email to confirm your account before signing in.</StatusMessage>
          <RouteLink to={routes.login}>Log in</RouteLink>
        </div>
      ) : <CredentialsForm action={title} registration={registration} onSubmit={submit} />}
    </section>
  )
}
