import type { ReactNode } from 'react'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

const contentId = 'main-content'

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell flex min-h-screen flex-col">
      <a href={'#' + contentId} className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3">Skip to content</a>
      <SiteHeader contentId={contentId} />
      <main id={contentId} tabIndex={-1} className="page-shell app-main min-w-0 flex-1">{children}</main>
      <SiteFooter />
    </div>
  )
}
