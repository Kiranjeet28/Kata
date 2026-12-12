import type { ComponentPropsWithRef, MouseEvent } from 'react'
import { navigate, usePathname } from './navigation'

export function RouteLink({ to, onClick, ...props }: Omit<ComponentPropsWithRef<'a'>, 'href'> & { to: string }) {
  const pathname = usePathname()

  function follow(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        (props.target && props.target !== '_self') || props.download !== undefined) return
    event.preventDefault()
    if (pathname !== to) navigate(to)
  }

  return <a {...props} href={to} onClick={follow} aria-current={pathname === to ? 'page' : undefined} />
}
