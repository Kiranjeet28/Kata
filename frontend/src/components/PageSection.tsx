import { useId } from 'react'
import type { ReactNode } from 'react'

export function PageSection({ title, children, headingLevel = 1 }: { title: string; children: ReactNode; headingLevel?: 1 | 2 }) {
  const heading = useId()
  const Heading = headingLevel === 1 ? 'h1' : 'h2'
  return <section aria-labelledby={heading} className="page-section"><Heading id={heading}>{title}</Heading>{children}</section>
}
