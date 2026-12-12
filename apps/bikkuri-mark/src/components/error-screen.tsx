import type { ComponentProps, ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'
import { BikkuriCharacter } from './bikkuri-character'
import { BikkuriShape } from './bikkuri-shape'
import { Logo } from './logo'

type ErrorScreenProps = Omit<ComponentProps<'main'>, 'children' | 'title'> & {
  /** 出す「！」。種類の意味は持たせず、顔で気持ちを伝える。`plain` は、種類を選ぶ前の地図のピンと同じ、顔のない「！」 */
  character: MarkKind | 'plain'
  /** 何が起きたか */
  title: string
  /** 見出しの補足。語の途中で折り返さないよう、折り返してよい所で分けて渡す */
  description: readonly string[]
  /** 次の操作のリンク。ボタンの形にする */
  action: ReactNode
}

/** 画面全体を使って、続けられないエラーを伝える。登録画面と同じ橙の面の上に、顔の付いた「！」を立たせる */
export function ErrorScreen({ character, title, description, action, className, ...props }: ErrorScreenProps) {
  return (
    <main className={cn('relative isolate flex min-h-dvh flex-col overflow-hidden px-4 text-center', className)} {...props}>
      {/* 登録画面のピンの画面の背景と同じ楕円 */}
      <div aria-hidden="true" className="pointer-events-none absolute top-1/2 -bottom-[142px] left-1/2 -z-10 w-[1040px] -translate-x-1/2 rounded-[50%] bg-primary-deep" />
      {/* 「！」の足元が、橙の面の上端に来る高さ */}
      <div className="flex h-[50dvh] shrink-0 flex-col items-center justify-between">
        <div className="flex h-[58px] shrink-0 items-center self-end pt-3">
          <Logo />
        </div>
        {character === 'plain' ? (
          // SVG の下端には影のための余白があるので、その分だけ下げて丸を橙の面に付ける
          <BikkuriShape className="h-[min(200px,28dvh)] w-auto translate-y-[9%]" />
        ) : (
          <BikkuriCharacter kind={character} className="h-[min(200px,28dvh)]" />
        )}
      </div>
      <div className="flex flex-col items-center pt-10 pb-8 font-bold text-white">
        <h1 className="text-title text-balance">{title}</h1>
        <p className="mt-2 text-lead">
          {description.map((phrase) => (
            <span key={phrase} className="inline-block">
              {phrase}
            </span>
          ))}
        </p>
        {/* リンクはルーターの Link を使うので、要素は使う側が作り、見た目だけをここで付ける */}
        <div
          className={cn(
            'mt-8 *:flex *:h-14 *:items-center *:rounded-full *:bg-surface *:px-8 *:text-body-l *:text-foreground *:shadow-overlay',
            '*:transition-transform *:duration-(--duration-interaction) *:active:translate-y-0.5 *:motion-reduce:transition-none',
            '*:hover:bg-surface-hover *:active:bg-surface-hover *:focus-visible:outline-2 *:focus-visible:outline-offset-2 *:focus-visible:outline-ring',
          )}
        >
          {action}
        </div>
      </div>
    </main>
  )
}
