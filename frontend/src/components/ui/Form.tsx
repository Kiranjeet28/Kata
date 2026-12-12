import type { ComponentPropsWithoutRef } from 'react'

export function Form({ pending = false, className = '', onSubmit, ...props }: ComponentPropsWithoutRef<'form'> & {
  pending?: boolean
}) {
  return (
    <form
      {...props}
      className={('form-fields ' + className).trim()}
      aria-busy={pending || props['aria-busy']}
      onSubmit={(event) => {
        if (pending) event.preventDefault()
        else onSubmit?.(event)
      }}
    />
  )
}
