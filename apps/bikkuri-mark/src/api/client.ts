import { hc } from 'hono/client'
// import type にして、Worker の実装を画面のバンドルに含めない
import type { AppType } from '@worker/interfaces/server'

export const apiClient = hc<AppType>(window.location.origin)
