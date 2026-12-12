import type { ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { fade, SURFACE_DROP, SURFACE_DROP_DELAY } from '@app/lib/motion'
import { cn } from '@app/lib/utils'
import { BikkuriCharacter } from './bikkuri-character'
import { BikkuriShape } from './bikkuri-shape'

export type CharacterMessageProps = {
  /** 出す「！」。種類の意味は持たせず、顔で気持ちを伝える。`plain` は、種類を選ぶ前の地図のピンと同じ、顔のない「！」 */
  character: MarkKind | 'plain'
  title: string
  /** 見出しの補足。語の途中で折り返さないよう、折り返してよい所で分けて渡す */
  description: readonly string[]
  /** 次の操作のリンクかボタン。ボタンの形にする */
  action: ReactNode
  /** true にすると、文言をその場で消し、「！」を橙の面と一緒に、少し上げてから下げて消す */
  leaving?: boolean
}

/** 画面の下半分を覆う橙の面に重ねる、「！」と文言と次の操作。面は使う側が描く */
export function CharacterMessage({
  character,
  title,
  description,
  action,
  leaving = false,
  dropClassName,
}: CharacterMessageProps & {
  /** 「！」を下げる距離の `translate-y-*`。面が下がる距離と同じにする */
  dropClassName: string
}) {
  return (
    <div className="flex flex-col px-4 text-center">
      {/* 「！」の足元が、橙の面の上端に来る高さ */}
      <div
        className={cn(
          'flex h-[50dvh] shrink-0 flex-col items-center justify-end transition-transform motion-reduce:transition-none',
          SURFACE_DROP,
          leaving && dropClassName,
        )}
      >
        <div className={cn(fade(!leaving), leaving && SURFACE_DROP_DELAY)}>
          {character === 'plain' ? (
            // SVG の下端には影のための余白があるので、その分だけ下げて丸を橙の面に付ける
            <BikkuriShape className="h-[min(200px,28dvh)] w-auto translate-y-[9%]" />
          ) : (
            <BikkuriCharacter kind={character} className="h-[min(200px,28dvh)]" />
          )}
        </div>
      </div>
      <div className={cn('flex flex-col items-center pt-10 pb-8 font-bold text-white', fade(!leaving))}>
        {/* 14 字の見出しが幅 360px の画面で 1 行に収まるよう、見出しだけ画面の端から 8px まで広げる */}
        <h1 className="-mx-2 text-heading text-balance">{title}</h1>
        <p className="mt-2 text-lead">
          {description.map((phrase) => (
            <span key={phrase} className="inline-block">
              {phrase}
            </span>
          ))}
        </p>
        {/*
          リンクはルーターの Link を使うので、要素は使う側が作り、見た目だけをここで付ける。
          橙の文字は、ほかのボタンのホバーの地（--surface-hover）の上ではコントラスト比が 3:1 を下回るので、押しても地を白のままにする
        */}
        <div
          className={cn(
            'mt-8 *:flex *:h-14 *:items-center *:rounded-full *:bg-surface *:px-8 *:text-heading *:text-primary-deep *:shadow-overlay',
            '*:transition-transform *:duration-(--duration-interaction) *:active:translate-y-0.5 *:motion-reduce:transition-none',
            '*:focus-visible:outline-2 *:focus-visible:outline-offset-2 *:focus-visible:outline-ring',
          )}
        >
          {action}
        </div>
      </div>
    </div>
  )
}
