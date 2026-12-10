import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ViewingScreen } from '@app/features/viewing/viewing-screen'

export const Route = createFileRoute('/')({
  validateSearch: z.object({ mark: z.string().optional() }),
  component: function Viewing() {
    const { mark } = Route.useSearch()
    return <ViewingScreen mark={mark} />
  },
})
