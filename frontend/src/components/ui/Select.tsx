import type { ComponentPropsWithRef } from 'react'
import { FormField } from './FormField'

type Props = Omit<ComponentPropsWithRef<'select'>, 'children' | 'multiple'> & {
  label: string
  options: Array<{ label: string; value: string; disabled?: boolean }>
  placeholder?: string
  helperText?: string
  error?: string
}

export function Select({
  id, label, options, placeholder, helperText, error, defaultValue, className = '', 'aria-describedby': describedBy, ...props
}: Props) {
  return (
    <FormField id={id} label={label} helperText={helperText} error={error} describedBy={describedBy}>
      {(field) => (
        <select
          {...props}
          {...field}
          aria-invalid={field['aria-invalid'] ?? props['aria-invalid']}
          className={'ui-input ' + className}
          defaultValue={props.value === undefined ? (defaultValue ?? (placeholder ? '' : undefined)) : undefined}
        >
          {placeholder && <option value="" disabled={props.required}>{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
          ))}
        </select>
      )}
    </FormField>
  )
}
