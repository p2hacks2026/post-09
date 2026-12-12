import { createFileRoute, redirect } from '@tanstack/react-router'
import { isValidMarkId } from '@shared/entity/mark/id'
import { Registration } from '@app/features/registration/registration'

export const Route = createFileRoute('/register/$id')({
  beforeLoad: ({ params }) => {
    if (!isValidMarkId(params.id)) {
      throw redirect({ to: '/errors/$kind', params: { kind: 'invalid-mark-id' }, replace: true })
    }
  },
  component: function Register() {
    const { id } = Route.useParams()
    return <Registration id={id} />
  },
})
