import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { Button } from './ui'

export function ResponsiveNavigation({ children, contentId }: { children: ReactNode; contentId: string }) {
  const [expanded, setExpanded] = useState(false)
  const menuId = useId()
  const toggle = useRef<HTMLButtonElement>(null)

  function dismiss(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || !expanded) return
    event.preventDefault()
    setExpanded(false)
    toggle.current?.focus()
  }

  function follow(event: MouseEvent<HTMLElement>) {
    if (!expanded || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!(event.target instanceof Element) || !event.target.closest('a[href], button')) return
    setExpanded(false)
    document.getElementById(contentId)?.focus({ preventScroll: true })
  }

  return (
    <>
      <Button
        ref={toggle}
        variant="outline"
        className="md:hidden"
        aria-controls={menuId}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        onKeyDown={dismiss}
      >
        Menu
      </Button>
      <nav
        id={menuId}
        aria-label="Main navigation"
        className={(expanded ? 'flex' : 'hidden') + ' w-full flex-col items-start gap-3 text-label md:flex md:w-auto md:flex-row md:items-center md:gap-5'}
        onClick={follow}
        onKeyDown={dismiss}
      >
        {children}
      </nav>
    </>
  )
}
