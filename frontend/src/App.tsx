import { ErrorBoundary } from './components/ErrorBoundary'
import { SiteHeader } from './components/SiteHeader'
import { AuthProvider, useAuth } from './context/AuthContext'
import { EventBookingProvider } from './context/EventBookingProvider'
import { AppRouter } from './routes/AppRouter'

function AppContent() {
  const { accessToken } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3">Skip to content</a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="page-shell min-w-0 flex-1 py-8">
        <EventBookingProvider key={accessToken}>
          <AppRouter />
        </EventBookingProvider>
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="page-shell py-4 text-caption text-muted">Kata Tickets</div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  )
}
