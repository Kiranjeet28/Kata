import { PageSection } from '../components/PageSection'
import { Feedback } from '../components/ui'
import { routes } from '../config/app'
import { RouteLink } from '../routes/RouteLink'

export default function AdminBookingsPage() {
  return (
    <PageSection title="Booking oversight">
      <Feedback kind="empty" message="A cross-account booking list is unavailable." />
      <RouteLink to={routes.admin}>Back to admin dashboard</RouteLink>
    </PageSection>
  )
}
