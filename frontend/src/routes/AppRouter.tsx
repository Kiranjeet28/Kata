import { lazy, Suspense, useEffect } from 'react'
import { PageSection } from '../components/PageSection'
import { Feedback } from '../components/ui'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { canManageEvents } from '../utils/permissions'
import { navigate, usePathname } from './navigation'
import { routeRegistry } from './routeRegistry'
import { RouteLink } from './RouteLink'

const routeTable = new Map(routeRegistry.map(({ path, access, load }) => [path, { access, Page: lazy(load) }]))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))

function LoginRedirect({ from }: { from: string }) {
  useEffect(() => { navigate(routes.login, true, { returnTo: from }) }, [from])
  return <Feedback kind="loading" message="Opening the sign-in page…" />
}

function AuthenticatedRedirect() {
  useEffect(() => { navigate(routes.events, true) }, [])
  return <Feedback kind="loading" message="Opening events…" />
}

export function AppRouter() {
  const { status, user } = useAuth()
  const path = usePathname().replace(/\/+$/, '') || routes.home
  const route = routeTable.get(path)

  if (route && (path === routes.login || path === routes.register)) {
    if (status === 'loading') return <Feedback kind="loading" message="Checking your session…" />
    if (status === 'authenticated') return <AuthenticatedRedirect />
  }

  if (route && route.access !== 'public') {
    if (status === 'loading') return <Feedback kind="loading" message="Checking your session…" />
    if (status === 'unauthenticated') return <LoginRedirect from={path} />
    if (route.access === 'admin' && !canManageEvents(user?.role ?? null)) {
      return (
        <PageSection title="Access denied">
          <Feedback kind="error" message="This page requires administrator access." />
          <RouteLink to={routes.events}>Browse events</RouteLink>
        </PageSection>
      )
    }
  }

  const Page = route?.Page ?? NotFoundPage
  return (
    <Suspense key={path} fallback={<Feedback kind="loading" message="Loading page…" loadingVariant="page" />}>
      <Page />
    </Suspense>
  )
}
