import type { ReactNode } from 'react'

export function CardHeader({ children }: { children: ReactNode }) {
  return <header role="group" className="space-y-1">{children}</header>
}
