import type { ReactNode } from 'react'

const styles = {
  loading: 'text-info',
  error: 'text-error',
  success: 'text-success',
  empty: 'text-muted',
}

export function Feedback({ kind, message, action }: {
  kind: keyof typeof styles
  message: string
  action?: ReactNode
}) {
  return (
    <div className={'rounded-lg border border-border bg-surface p-4 ' + styles[kind]}>
      <p
        role={kind === 'error' ? 'alert' : 'status'}
        aria-live={kind === 'error' ? undefined : 'polite'}
        className="flex items-center gap-2"
      >
        {kind === 'loading' && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />}
        {message}
      </p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
