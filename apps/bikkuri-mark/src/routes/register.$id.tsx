import { createFileRoute, redirect } from '@tanstack/react-router'
import { isValidMarkId } from '@shared/entity/mark/id'
import { RegistrationScreen } from '@app/features/registration/registration-screen'

export const Route = createFileRoute('/register/$id')({
  beforeLoad: ({ params }) => {
    if (!isValidMarkId(params.id)) {
      throw redirect({ to: '/errors/$kind', params: { kind: 'invalid-mark-id' }, replace: true })
    }
  },
  component: function Register() {
    const { id } = Route.useParams()
    return <RegistrationScreen id={id} />
  },
})
