import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Button } from './Button'

const focusable = 'button, a[href], input:not([type="hidden"]), select, textarea, [tabindex]'

function tabStops(dialog: HTMLDialogElement) {
  return [...dialog.querySelectorAll<HTMLElement>(focusable)].filter((control) =>
    control.tabIndex >= 0 &&
    !control.matches(':disabled, [aria-disabled="true"]') &&
    !control.closest('[hidden], [inert], [aria-hidden="true"]') &&
    (typeof control.checkVisibility !== 'function' || control.checkVisibility({ visibilityProperty: true })),
  )
}

export function Dialog({ title, open, onClose, closeDisabled = false, describedBy, children }: {
  title: string
  open: boolean
  onClose(): void
  closeDisabled?: boolean
  describedBy?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const previous = document.activeElement

    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
    const initialFocus = tabStops(dialog)[0] ?? titleRef.current
    initialFocus?.focus()

    return () => {
      if (typeof dialog.close === 'function') dialog.close()
      else dialog.removeAttribute('open')
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    const active = document.activeElement
    if (open && closeDisabled && dialog && (!dialog.contains(active) || active?.matches(':disabled'))) {
      titleRef.current?.focus()
    }
  }, [open, closeDisabled])

  function close() {
    if (!closeDisabled) onClose()
  }

  function handleKeys(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }
    if (event.key !== 'Tab') return

    const controls = tabStops(event.currentTarget)
    const first = controls.at(0)
    const last = controls.at(-1)
    const active = document.activeElement
    if (!first || !last) {
      event.preventDefault()
      titleRef.current?.focus()
    } else if (!controls.some((control) => control === active) || active === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const target = event.shiftKey ? last : first
      target.focus()
    }
  }

  if (!open) return null

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={describedBy}
      aria-modal="true"
      className="ui-dialog"
      onKeyDown={handleKeys}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX >= bounds.right || event.clientY < bounds.top || event.clientY >= bounds.bottom) close()
      }}
      onCancel={(event) => { event.preventDefault(); close() }}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <h2 ref={titleRef} tabIndex={-1} id={titleId}>{title}</h2>
        <Button variant="outline" size="sm" disabled={closeDisabled} onClick={close} aria-label={'Close ' + title}>Close</Button>
      </div>
      {children}
    </dialog>
  )
}
