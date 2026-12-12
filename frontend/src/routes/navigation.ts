import { useSyncExternalStore } from 'react'

const navigationEvent = 'kata:navigation'

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener)
  window.addEventListener(navigationEvent, listener)
  return () => {
    window.removeEventListener('popstate', listener)
    window.removeEventListener(navigationEvent, listener)
  }
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => window.location.pathname)
}

type RouteState = { returnTo?: string }

export function getReturnPath(): string | null {
  const path: unknown = window.history.state?.returnTo
  return typeof path === 'string' && path.startsWith('/') && new URL(path, window.location.origin).origin === window.location.origin
    ? path
    : null
}

export function navigate(to: string, replace = false, state: RouteState | null = null) {
  if (replace) {
    window.history.replaceState(state, '', to)
  } else {
    window.history.pushState(state, '', to)
  }
  window.dispatchEvent(new Event(navigationEvent))
  document.documentElement.scrollTop = 0
}
