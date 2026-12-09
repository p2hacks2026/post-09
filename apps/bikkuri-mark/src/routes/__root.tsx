import { createRootRoute, Outlet } from '@tanstack/react-router'

export const Route = createRootRoute({ component: Root })

// アプリはスマートフォンで使うので、PC などの広い画面でもスマートフォンの幅で中央に表示し、左右は背景で埋める
function Root() {
  return (
    <div className="min-h-dvh bg-backdrop">
      <div className="mx-auto min-h-dvh max-w-md bg-background">
        <Outlet />
      </div>
    </div>
  )
}
