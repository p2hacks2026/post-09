import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

type TextareaProps = ComponentProps<'textarea'>

/** 140 字ほどの文を入力するテキストボックス */
export function Textarea({ className, rows = 8, ...props }: TextareaProps) {
  return (
    <textarea
      // 幅 360px で全角 20 字ほどが 1 行に入るので、140 字は 7 行。禁則で行が増える分を 1 行足している
      rows={rows}
      className={cn(
        // 16px 未満にすると、iOS がフォーカスしたときに画面を拡大する
        'block w-full resize-none border-2 border-line bg-background px-3 py-2 text-base leading-6 text-foreground',
        'placeholder:text-muted-foreground focus:outline-2 focus:outline-offset-2 focus:outline-ring',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
