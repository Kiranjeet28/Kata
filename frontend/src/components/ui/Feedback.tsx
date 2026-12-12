import type { ReactNode } from 'react'
import { EmptyState } from './EmptyState'
import { ErrorMessage } from './ErrorMessage'
import { LoadingState } from './LoadingState'
import type { LoadingVariant } from './Skeleton'
import { SuccessNotification } from './SuccessNotification'

export function Feedback({ kind, message, action, loadingVariant }: {
  kind: 'loading' | 'error' | 'success' | 'empty'
  message: string
  action?: ReactNode
  loadingVariant?: LoadingVariant
}) {
  if (kind === 'error') return <ErrorMessage error={message} action={action} />
  if (kind === 'empty') return <EmptyState title={message} action={action} />
  const content = kind === 'loading'
    ? <LoadingState message={message} variant={loadingVariant} />
    : <SuccessNotification message={message} />
  return action ? <div className="grid gap-3">{content}{action}</div> : content
}
