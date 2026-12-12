import { useId } from 'react'
import type { ReactNode } from 'react'

type ControlProps = {
  id: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function FormField({ id, label, helperText, error, describedBy, children }: {
  id?: string
  label: string
  helperText?: string
  error?: string
  describedBy?: string
  children(field: ControlProps): ReactNode
}) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const helperId = fieldId + '-hint'
  const errorId = fieldId + '-error'
  const description = [describedBy, helperText && helperId, error && errorId].filter(Boolean).join(' ')

  return (
    <div className="field-label">
      <label htmlFor={fieldId}>{label}</label>
      {children({ id: fieldId, 'aria-invalid': error ? true : undefined, 'aria-describedby': description || undefined })}
      {helperText && <p id={helperId} className="text-caption font-normal text-muted">{helperText}</p>}
      {error && <p id={errorId} className="field-hint">{error}</p>}
    </div>
  )
}
