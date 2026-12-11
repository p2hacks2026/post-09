import { createFileRoute } from '@tanstack/react-router'
import { ErrorPage } from '@app/features/errors/error-page'

export const Route = createFileRoute('/errors/$kind')({
  component: function Errors() {
    const { kind } = Route.useParams()
    return <ErrorPage kind={kind} />
  },
})
