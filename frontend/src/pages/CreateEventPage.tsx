import { CreateEventForm } from '../components/CreateEventForm'
import { PageSection } from '../components/PageSection'
import { routes } from '../config/app'
import { navigate } from '../routes/navigation'
import { RouteLink } from '../routes/RouteLink'

export default function CreateEventPage() {
  return (
    <div className="form-panel rounded-xl border border-border bg-surface p-6">
      <PageSection title="Create event">
        <CreateEventForm onSuccess={() => navigate(routes.adminEvents, true)} />
        <RouteLink to={routes.adminEvents}>Back to manage events</RouteLink>
      </PageSection>
    </div>
  )
}
