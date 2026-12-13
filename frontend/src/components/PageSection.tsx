import { useId } from 'react'
import type { ReactNode } from 'react'

export function PageSection({ title, children, headingLevel = 1, action }: { title: string; children: ReactNode; headingLevel?: 1 | 2; action?: ReactNode }) {
  const heading = useId()
  const Heading = headingLevel === 1 ? 'h1' : 'h2'
  return <section aria-labelledby={heading} className="page-section">
    <div className="page-section-heading"><Heading id={heading}>{title}</Heading>{action}</div>
    {children}
  </section>
}
