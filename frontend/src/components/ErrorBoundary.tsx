import { Component } from 'react'
import type { ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <section role="alert" className="rounded-lg border border-red-300 bg-red-50 p-5 text-red-950">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="mt-2">Reload the page to try again.</p>
          <button className="button mt-4" type="button" onClick={() => window.location.reload()}>Reload page</button>
        </section>
      </main>
    )
  }
}
