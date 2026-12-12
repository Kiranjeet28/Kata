import type { ReactElement, ReactNode } from 'react'
import { render, renderHook } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../src/App'
import { storageKeys } from '../src/config/app'
import { AuthProvider, useAuth } from '../src/context/AuthContext'
import { EventBookingProvider } from '../src/context/EventBookingProvider'
import type { User } from '../src/types/api'
import { tokenFor } from './fixtures'

type Options = { path?: string; user?: User }

function prepare({ path = '/', user }: Options) {
  history.replaceState(null, '', path)
  if (user) localStorage.setItem(storageKeys.accessToken, tokenFor(user))
  return userEvent.setup()
}

function SessionData({ children }: { children: ReactNode }) {
  const { accessToken } = useAuth()
  return <EventBookingProvider key={accessToken}>{children}</EventBookingProvider>
}

function Providers({ children }: { children: ReactNode }) {
  return <AuthProvider><SessionData>{children}</SessionData></AuthProvider>
}

export function renderApp(options: Options = {}) {
  const user = prepare(options)
  return { ...render(<App />), user }
}

export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const user = prepare(options)
  return { ...render(ui, { wrapper: Providers }), user }
}

export function renderHookWithProviders<Result>(callback: () => Result, options: Options = {}) {
  prepare(options)
  return renderHook(callback, { wrapper: Providers })
}
