import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

type InlineMessageProps = Omit<ComponentProps<'p'>, 'children'> & {
  /** 表示するメッセージ。null のときも 1 行分の場所を取っておく */
  message: string | null
}

/** 操作した要素の近くに、操作の失敗を 1 行で伝えるメッセージ */
export function InlineMessage({ message, className, ...props }: InlineMessageProps) {
  return (
    // 読み上げは、role="alert" の要素が先にあって中身が変わったときに起きるので、メッセージがなくても要素は残す
    <p role="alert" className={cn('flex h-6 items-center gap-2 text-body-s text-foreground', className)} {...props}>
      {message !== null && (
        <>
          <span
            aria-hidden="true"
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground text-caption font-bold text-background"
          >
            ！
          </span>
          {/* 1 行に収まらない文字は省略し、高さを変えない。読み上げでは省略しない */}
          <span className="min-w-0 truncate">{message}</span>
        </>
      )}
    </p>
  )
}
