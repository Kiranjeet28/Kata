import { Button } from './Button'

export function SuccessNotification({ message, onDismiss }: { message: string; onDismiss?(): void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-surface p-4 text-success">
      <p role="status" aria-live="polite">{message}</p>
      {onDismiss && <Button variant="ghost" size="sm" aria-label="Dismiss notification" onClick={onDismiss}>Dismiss</Button>}
    </div>
  )
}
