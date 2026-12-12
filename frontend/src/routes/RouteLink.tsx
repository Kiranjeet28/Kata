import type { MouseEvent, ReactNode } from 'react'
import { navigate, usePathname } from './navigation'

export function RouteLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  const pathname = usePathname()

  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (pathname !== to) navigate(to)
  }

  return (
    <a href={to} onClick={follow} className={className} aria-current={pathname === to ? 'page' : undefined}>
      {children}
    </a>
  )
}
