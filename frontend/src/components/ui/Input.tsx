import { useId } from 'react'
import type { ComponentPropsWithoutRef } from 'react'

type Props = ComponentPropsWithoutRef<'input'> & { label: string; error?: string }

export function Input({ id, label, error, className = '', 'aria-describedby': describedBy, ...props }: Props) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = inputId + '-error'
  const description = [describedBy, error && errorId].filter(Boolean).join(' ')

  return (
    <div className="field-label">
      <label htmlFor={inputId}>{label}</label>
      <input
        {...props}
        id={inputId}
        className={'ui-input ' + className}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={description || undefined}
      />
      {error && <p id={errorId} className="field-hint">{error}</p>}
    </div>
  )
}
