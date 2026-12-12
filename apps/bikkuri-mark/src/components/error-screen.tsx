import type { ComponentProps } from 'react'
import { SURFACE_DROP } from '@app/lib/motion'
import { cn } from '@app/lib/utils'
import { CharacterMessage, type CharacterMessageProps } from './character-message'
import { Logo } from './logo'

/** 橙の面の上端が、画面の下端に来るまでの距離 */
const DROP = 'translate-y-[50dvh]'

type ErrorScreenProps = Omit<ComponentProps<'main'>, 'children' | 'title'> & CharacterMessageProps

/** 画面全体を使って、続けられないエラーを伝える。登録画面と同じ橙の面の上に、顔の付いた「！」を立たせる */
export function ErrorScreen({ character, title, description, action, leaving = false, className, ...props }: ErrorScreenProps) {
  return (
    <main className={cn('relative isolate min-h-dvh overflow-hidden', className)} {...props}>
      {/* 登録画面の開始の画面の背景と同じ楕円 */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-1/2 -bottom-[142px] left-1/2 -z-10 w-[1040px] -translate-x-1/2 rounded-[50%] bg-primary-deep transition-transform motion-reduce:transition-none',
          SURFACE_DROP,
          leaving && DROP,
        )}
      />
      <div className="absolute top-0 right-4 flex h-[58px] items-center pt-3">
        {/* ScreenHeader のロゴと同じ位置にする */}
        <Logo className="-translate-y-1.5" />
      </div>
      <CharacterMessage character={character} title={title} description={description} action={action} leaving={leaving} dropClassName={DROP} />
    </main>
  )
}
