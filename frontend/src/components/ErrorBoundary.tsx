import { Component } from 'react'
import type { ReactNode } from 'react'
import { Button } from './ui'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <section role="alert" className="rounded-lg border border-error/30 bg-surface p-5 text-error">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="mt-2">Try reopening this page.</p>
          <Button className="mt-4" onClick={() => this.setState({ failed: false })}>Try again</Button>
        </section>
      </main>
    )
  }
}
