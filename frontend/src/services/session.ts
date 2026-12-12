import { storageKeys } from '../config/app'

const subscribers = new Set<() => void>()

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

  for (const subscriber of subscribers) subscriber()
}

export function subscribeToSession(subscriber: () => void): () => void {
  subscribers.add(subscriber)
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKeys.accessToken || event.key === null) subscriber()
  }
  window.addEventListener('storage', onStorage)

  return () => {
    subscribers.delete(subscriber)
    window.removeEventListener('storage', onStorage)
  }
}

export function expiresAt(token: string): number {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const claims: { exp?: unknown } = JSON.parse(atob(payload))
    return typeof claims.exp === 'number' && Number.isFinite(claims.exp) ? claims.exp * 1000 : 0
  } catch {
    return 0
  }
}

export function activeToken(): string | null {
  const token = readToken()
  return token && expiresAt(token) > Date.now() ? token : null
}
