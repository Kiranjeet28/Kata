import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { getCurrentUser, login as requestLogin, logout as clearSession, register } from '../services/auth'
import { expiresAt, readToken, subscribeToSession, writeToken } from '../services/session'
import type { ApiError, AuthStatus, LoginInput, User } from '../types/api'
import { normalizeApiError } from '../utils/errors'

type AuthState = {
  accessToken: string | null
  user: User | null
  status: AuthStatus
  error: ApiError | null
  login(input: LoginInput): Promise<void>
  register(input: LoginInput): Promise<User>
  logout(): void
}

type Session = { token: string; user: User | null; error: ApiError | null }

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const token = useSyncExternalStore(subscribeToSession, readToken)
  const [session, setSession] = useState<Session | null>(null)
  const currentSession = token && session?.token === token ? session : null
  const user = currentSession?.user ?? null
  const status = user ? 'authenticated' : token && !currentSession ? 'loading' : 'unauthenticated'

  useEffect(() => {
    if (!token) return
    let timer: number

    function expireSession() {
      if (readToken() !== token || token === null) return
      const remaining = expiresAt(token) - Date.now()
      if (remaining <= 0) {
        writeToken(null)
        return
      }
      timer = window.setTimeout(expireSession, Math.min(remaining, 2_147_483_647))
    }

    expireSession()
    return () => window.clearTimeout(timer)
  }, [token])

  useEffect(() => {
    if (!token || currentSession || expiresAt(token) <= Date.now()) return
    let active = true

    void getCurrentUser().then(
      (profile) => {
        if (active && readToken() === token) setSession({ token, user: profile, error: null })
      },
      (error: unknown) => {
        if (active && readToken() === token) setSession({ token, user: null, error: normalizeApiError(error) })
      },
    )

    return () => { active = false }
  }, [token, currentSession])

  async function login(input: LoginInput) {
    const response = await requestLogin(input)
    if (expiresAt(response.accessToken) <= Date.now()) {
      throw new Error('The server returned an expired or invalid session.')
    }
    setSession({ token: response.accessToken, user: response.user, error: null })
    writeToken(response.accessToken)
  }

  function logout() {
    clearSession()
    setSession(null)
  }

  return (
    <AuthContext.Provider value={{
      accessToken: user ? token : null,
      user,
      status,
      error: currentSession?.error ?? null,
      login,
      register,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

// Keep the provider and its public hook together.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth requires an AuthProvider')
  return auth
}
