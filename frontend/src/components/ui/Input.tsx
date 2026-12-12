import type { ComponentPropsWithRef, ReactNode } from 'react'
import { FormField } from './FormField'

type Props = ComponentPropsWithRef<'input'> & {
  label: string
  error?: string
  helperText?: string
  startAddon?: ReactNode
  endAddon?: ReactNode
}

export function Input({
  id, label, error, helperText, startAddon, endAddon, className = '', 'aria-describedby': describedBy, ...props
}: Props) {
  const adorned = startAddon != null || endAddon != null

  return (
    <FormField id={id} label={label} helperText={helperText} error={error} describedBy={describedBy}>
      {(field) => {
        const input = (
          <input
            {...props}
            {...field}
            aria-invalid={field['aria-invalid'] ?? props['aria-invalid']}
            className={'ui-input ' + (adorned ? 'border-0 ' : '') + className}
          />
        )

        return adorned ? (
          <div className="flex min-w-0 items-center rounded-lg border border-border bg-surface has-aria-invalid:border-error">
            {startAddon != null && <span className="shrink-0 ps-3 text-caption text-muted">{startAddon}</span>}
            {input}
            {endAddon != null && <span className="shrink-0 pe-3 text-caption text-muted">{endAddon}</span>}
          </div>
        ) : input
      }}
    </FormField>
  )
}
