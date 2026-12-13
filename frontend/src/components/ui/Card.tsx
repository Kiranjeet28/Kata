import type { ReactNode } from 'react'
import { CardHeader } from './CardHeader'

type Props = {
  title?: string
  subtitle?: string
  children: ReactNode
  heading?: 'h2' | 'h3' | 'h4'
  className?: string
}

export function Card({ title, subtitle, heading: Heading = 'h2', className, children }: Props) {
  return (
    <article className={className ?? 'flex h-full min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-5'}>
      {title && (
        <CardHeader>
          {subtitle && <p className="text-caption text-muted">{subtitle}</p>}
          <Heading>{title}</Heading>
        </CardHeader>
      )}
      {children}
    </article>
  )
}
