import { Slot, Slottable } from '@radix-ui/react-slot'
import type { ComponentPropsWithRef, SyntheticEvent } from 'react'
import { Spinner } from './Spinner'

type NativeButtonProps = ComponentPropsWithRef<'button'> & { asChild?: false }
type SlottedButtonProps = ComponentPropsWithRef<typeof Slot> & { asChild: true; disabled?: boolean }
type Props = (NativeButtonProps | SlottedButtonProps) & {
  variant?: 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  loading?: boolean
}

function preventActivation(event: SyntheticEvent) {
  event.preventDefault()
  event.stopPropagation()
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  ...props
}: Props) {
  const shared = {
    className: ('ui-button ' + className).trim(),
    'aria-busy': loading || props['aria-busy'],
    'data-variant': variant,
    'data-size': size,
  }

  if (props.asChild) {
    const { asChild, disabled, children, ...slotted } = props
    const unavailable = Boolean(disabled || loading)
    return (
      <Slot
        {...slotted}
        {...shared}
        data-as-child={asChild}
        aria-disabled={unavailable || slotted['aria-disabled']}
        tabIndex={unavailable ? -1 : slotted.tabIndex}
        onClickCapture={unavailable ? preventActivation : slotted.onClickCapture}
        onKeyDownCapture={(event) => {
          if (unavailable && (event.key === 'Enter' || event.key === ' ')) preventActivation(event)
          else slotted.onKeyDownCapture?.(event)
        }}
      >
        {loading && <Spinner />}
        <Slottable>{children}</Slottable>
      </Slot>
    )
  }

  const { asChild, disabled, type = 'button', children, ...native } = props
  return (
    <button {...native} {...shared} data-as-child={asChild} type={type} disabled={disabled || loading}>
      {loading && <Spinner />}
      {children}
    </button>
  )
}
