import { useId } from 'react'
import type { ReactNode } from 'react'

export function PageSection({ title, children }: { title: string; children: ReactNode }) {
  const heading = useId()
  return <section aria-labelledby={heading} className="page-section"><h1 id={heading}>{title}</h1>{children}</section>
}
