import { storageKeys } from '../config/app'
import { clearSessionQueries } from './queryCache'

const subscribers = new Set<() => void>()

function notifySessionChange() {
  clearSessionQueries()
  for (const subscriber of subscribers) subscriber()
}

function onStorage(event: StorageEvent) {
  if (event.key === storageKeys.accessToken || event.key === null) notifySessionChange()
}

export function readToken(): string | null {
  return localStorage.getItem(storageKeys.accessToken)
}

export function writeToken(token: string | null): void {
  if (token === readToken()) return

  if (token === null) {
    localStorage.removeItem(storageKeys.accessToken)
  } else {
    localStorage.setItem(storageKeys.accessToken, token)
  }

  notifySessionChange()
}

export function subscribeToSession(subscriber: () => void): () => void {
  subscribers.add(subscriber)
  if (subscribers.size === 1) window.addEventListener('storage', onStorage)

  return () => {
    subscribers.delete(subscriber)
    if (subscribers.size === 0) window.removeEventListener('storage', onStorage)
  }
}

export function expiresAt(token: string): number {
  const segments = token.split('.')
  if (segments.length !== 3 || !segments.every((segment) => /^[A-Za-z0-9_-]+$/.test(segment))) return 0
  try {
    const payload = segments[1].replace(/-/g, '+').replace(/_/g, '/')
    const claims: { exp?: unknown } = JSON.parse(atob(payload))
    const expiration = typeof claims.exp === 'number' ? claims.exp * 1000 : 0
    return Number.isFinite(expiration) ? expiration : 0
  } catch {
    return 0
  }
}

export function activeToken(): string | null {
  const token = readToken()
  return token && expiresAt(token) > Date.now() ? token : null
}
