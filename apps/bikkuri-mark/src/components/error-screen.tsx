import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@app/lib/utils'

type ErrorScreenProps = Omit<ComponentProps<'main'>, 'children' | 'title'> & {
  /** 何が起きたか */
  title: string
  /** 見出しの補足 */
  description: string
  /** 次の操作のリンク。ボタンの形にする */
  action: ReactNode
}

/** 画面全体を使って、続けられないエラーを伝える */
export function ErrorScreen({ title, description, action, className, ...props }: ErrorScreenProps) {
  return (
    <main className={cn('flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center', className)} {...props}>
      <p aria-hidden="true" className="text-display font-bold">
        ！
      </p>
      <h1 className="text-title font-bold">{title}</h1>
      <p className="text-body-s">{description}</p>
      {/* リンクはルーターの Link を使うので、要素は使う側が作り、見た目だけをここで付ける */}
      <div
        className={cn(
          '*:inline-block *:border-2 *:border-foreground *:bg-foreground *:px-4 *:py-2 *:text-background',
          '*:focus-visible:outline-2 *:focus-visible:outline-offset-2 *:focus-visible:outline-ring',
        )}
      >
        {action}
      </div>
    </main>
  )
}
