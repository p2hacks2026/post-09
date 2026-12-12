import { createRootRoute, Outlet } from '@tanstack/react-router'
import { ErrorPage } from '@app/features/errors/error-page'

export const Route = createRootRoute({
  notFoundComponent: () => <ErrorPage kind="not-found" />,
  // アプリはスマートフォンで使うので、PC などの広い画面でもスマートフォンの幅で中央に表示し、左右は背景で埋める
  component: function Root() {
    return (
      <div className="min-h-dvh bg-backdrop">
        <div className="mx-auto min-h-dvh max-w-md bg-background">
          <Outlet />
        </div>
      </div>
    )
  },
})
