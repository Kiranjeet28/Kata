import type { ReactNode } from 'react'

type Props = {
  title: string
  subtitle?: string
  children: ReactNode
  heading?: 'h2' | 'h3' | 'h4'
}

export function Card({ title, subtitle, heading: Heading = 'h2', children }: Props) {
  return (
    <article className="flex h-full min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-5">
      <div className="space-y-1">
        {subtitle && <p className="text-caption text-muted">{subtitle}</p>}
        <Heading>{title}</Heading>
      </div>
      {children}
    </article>
  )
}
