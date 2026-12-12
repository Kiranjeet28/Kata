import { Skeleton } from './Skeleton'
import type { LoadingVariant } from './Skeleton'
import { Spinner } from './Spinner'

export function LoadingState({ message, variant = 'inline' }: { message: string; variant?: LoadingVariant }) {
  return (
    <div data-loading={variant} className="grid gap-3 rounded-lg border border-border bg-surface p-4 text-info">
      <p role="status" aria-live="polite" className="flex items-center gap-2"><Spinner />{message}</p>
      {variant !== 'inline' && <Skeleton variant={variant} />}
    </div>
  )
}
