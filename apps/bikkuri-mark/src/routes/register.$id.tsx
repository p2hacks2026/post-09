import { createFileRoute } from '@tanstack/react-router'
import { RegistrationScreen } from '@app/features/registration/registration-screen'

export const Route = createFileRoute('/register/$id')({
  component: function Register() {
    const { id } = Route.useParams()
    return <RegistrationScreen id={id} />
  },
})
