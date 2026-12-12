import { PageSection } from '../components/PageSection'
import { Button } from '../components/ui'
import { routes } from '../config/app'
import { useAuth } from '../context/AuthContext'
import { RouteLink } from '../routes/RouteLink'

export default function NotFoundPage() {
  const { user } = useAuth()

  return (
    <PageSection title="404 Page not found">
      <p>The address may have changed, or the page may have been removed.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild><RouteLink to={routes.events}>Browse events</RouteLink></Button>
        {user && <Button asChild variant="outline"><RouteLink to={routes.bookings}>My bookings</RouteLink></Button>}
      </div>
    </PageSection>
  )
}
