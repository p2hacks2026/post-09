import type { ComponentProps } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'
import { bikkuriKinds } from './bikkuri-kinds'

type BikkuriButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** びっくりの種類 */
  variant: MarkKind
}

/** びっくりの種類を 1 つ選んで確定するボタン */
export function BikkuriButton({ variant, className, type = 'button', ...props }: BikkuriButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex size-28 flex-col items-center justify-center gap-1 border-2 border-line bg-background text-foreground',
        'hover:bg-surface-hover active:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {/* 種類ごとの「！」の形は決まっていないので、どの種類も同じ「！」を表示し、下に出す名前で見分ける */}
      <span aria-hidden="true" className="text-5xl leading-none font-bold">
        ！
      </span>
      <span className="text-xs text-muted-foreground">{bikkuriKinds[variant]}</span>
    </button>
  )
}
