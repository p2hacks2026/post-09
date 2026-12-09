import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import App from '@app/App'

// 閲覧画面ができるまでは、テンプレートの画面を出す。mark は登録画面から遷移したときに付く（docs/spec/index.md）
export const Route = createFileRoute('/')({
  validateSearch: z.object({ mark: z.string().optional() }),
  component: App,
})
