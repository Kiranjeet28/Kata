import type { ReactNode } from 'react'

export function CardFooter({ children }: { children: ReactNode }) {
  return <footer role="group" className="mt-auto border-t border-border pt-4">{children}</footer>
}
