import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router'
import { useState, type ComponentProps } from 'react'
import { ErrorPage } from '@app/features/errors/error-page'
import { Registration } from '@app/features/registration/registration'
import { ViewingScreen } from '@app/features/viewing/viewing-screen'

type ScreenProps = {
  /** 開く URL。`/`、`/register/<ID>`、`/errors/<種類>` */
  path: string
  /** 登録の開始画面を出さずに、登録画面から始める */
  started?: boolean
  /** 登録画面を、入力の途中から始めるときの値。渡すと、開始画面は出さない */
  initial?: ComponentProps<typeof Registration>['initial']
  /** 登録した直後の導入を見せる時間（ms） */
  introMs?: number
}

/**
 * アプリの画面を、URL を指定して Storybook の中に表示する。
 * `src/routes/` のルートは画面に途中の状態を渡せないので、同じ URL のルートをここで組み立てる。画面の中の遷移はそのまま動く
 */
export function Screen({ path, started = false, initial, introMs }: ScreenProps) {
  const [router] = useState(() => {
    const root = createRootRoute({
      component: () => (
        <div className="mx-auto min-h-dvh max-w-md bg-background">
          <Outlet />
        </div>
      ),
    })
    const viewing = createRoute({
      getParentRoute: () => root,
      path: '/',
      validateSearch: (search): { mark?: string } => (typeof search.mark === 'string' ? { mark: search.mark } : {}),
      component: function Viewing() {
        return <ViewingScreen mark={viewing.useSearch().mark} {...(introMs !== undefined && { introMs })} />
      },
    })
    const register = createRoute({
      getParentRoute: () => root,
      path: '/register/$id',
      component: function Register() {
        return <Registration id={register.useParams().id} initialStarted={started || initial !== undefined} {...(initial && { initial })} />
      },
    })
    const errors = createRoute({
      getParentRoute: () => root,
      path: '/errors/$kind',
      component: function Errors() {
        return <ErrorPage kind={errors.useParams().kind} />
      },
    })
    return createRouter({
      routeTree: root.addChildren([viewing, register, errors]),
      history: createMemoryHistory({ initialEntries: [path] }),
    })
  })
  return <RouterProvider router={router} />
}
