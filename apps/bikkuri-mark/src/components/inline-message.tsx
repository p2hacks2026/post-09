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
    <p role="alert" className={cn('flex h-8 justify-center', className)} {...props}>
      {message !== null && (
        // 登録画面の橙の面の上でも読めるよう、白い地に載せる
        <span className="flex max-w-full items-center gap-1.5 rounded-full bg-surface pr-3 pl-1.5 text-body-s font-bold text-foreground shadow-overlay">
          <span
            aria-hidden="true"
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-deep text-caption text-white"
          >
            ！
          </span>
          {/* 1 行に収まらない文字は省略し、高さを変えない。読み上げでは省略しない。幅 360px の画面でも 20 字ほどが収まるよう、狭い画面では字間を詰める */}
          <span className="min-w-0 truncate max-[374px]:tracking-tighter">{message}</span>
        </span>
      )}
    </p>
  )
}
