import { ErrorBoundary } from './components/ErrorBoundary'
import { SiteHeader } from './components/SiteHeader'
import { AuthProvider, useAuth } from './context/AuthContext'
import { EventBookingProvider } from './context/EventBookingProvider'
import { AppRouter } from './routes/AppRouter'

function AppContent() {
  const { accessToken } = useAuth()

  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3">Skip to content</a>
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <EventBookingProvider key={accessToken}>
          <AppRouter />
        </EventBookingProvider>
      </main>
    </>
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
