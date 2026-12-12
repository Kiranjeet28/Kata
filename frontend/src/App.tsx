import { ErrorBoundary } from './components/ErrorBoundary'
import { RootLayout } from './components/RootLayout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { EventBookingProvider } from './context/EventBookingProvider'
import { AppRouter } from './routes/AppRouter'

function AppContent() {
  const { accessToken } = useAuth()

  return (
    <RootLayout>
      <EventBookingProvider key={accessToken}>
        <AppRouter />
      </EventBookingProvider>
    </RootLayout>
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
