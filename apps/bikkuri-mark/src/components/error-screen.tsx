import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'
import { CharacterMessage, type CharacterMessageProps } from './character-message'
import { Logo } from './logo'

type ErrorScreenProps = Omit<ComponentProps<'main'>, 'children' | 'title'> & CharacterMessageProps

/** 画面全体を使って、続けられないエラーを伝える。登録画面と同じ橙の面の上に、顔の付いた「！」を立たせる */
export function ErrorScreen({ character, title, description, action, className, ...props }: ErrorScreenProps) {
  return (
    <main className={cn('relative isolate min-h-dvh overflow-hidden', className)} {...props}>
      {/* 登録画面の開始の画面の背景と同じ楕円 */}
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 -bottom-[142px] left-1/2 -z-10 w-[1040px] -translate-x-1/2 rounded-[50%] bg-primary-deep" />
      <div className="absolute top-0 right-4 flex h-[58px] items-center pt-3">
        <Logo />
      </div>
      <CharacterMessage character={character} title={title} description={description} action={action} />
    </main>
  )
}
