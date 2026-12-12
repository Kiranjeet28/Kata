import type { ReactNode } from 'react'
import { normalizeApiError } from '../../utils/errors'
import { Button } from './Button'

export function ErrorMessage({ error, variant = 'banner', onRetry, action }: {
  error: unknown
  variant?: 'inline' | 'banner'
  onRetry?(): void
  action?: ReactNode
}) {
  const message = typeof error === 'string' ? error : normalizeApiError(error).message
  return (
    <div role="alert" data-variant={variant} className={variant === 'inline'
      ? 'grid gap-2 text-caption text-error'
      : 'grid gap-3 rounded-lg border border-error/30 bg-surface p-4 text-error'}>
      <p>{message}</p>
      {(action || onRetry) && <div>{action ?? <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}</div>}
    </div>
  )
}
