import { useId } from 'react'
import type { ReactNode } from 'react'

export function EmptyState({ title, description, icon, action }: {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
}) {
  const heading = useId()
  return (
    <section aria-labelledby={heading} className="grid justify-items-start gap-3 rounded-xl border border-border bg-surface p-5">
      <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-background text-lg text-muted">{icon ?? '○'}</span>
      <h2 id={heading} className="text-h3">{title}</h2>
      {description && <p className="text-muted">{description}</p>}
      {action && <div>{action}</div>}
    </section>
  )
}
