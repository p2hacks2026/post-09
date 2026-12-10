import type { ComponentProps } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'
import { bikkuriKinds } from './bikkuri-kinds'

type BikkuriFilterButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-pressed'> & {
  /** びっくりの種類 */
  variant: MarkKind
  /** その種類を表示しているか */
  pressed: boolean
}

/** びっくりの種類ごとに、表示と非表示を切り替えるボタン */
export function BikkuriFilterButton({ variant, pressed, className, type = 'button', ...props }: BikkuriFilterButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cn(
        'inline-flex h-16 items-center justify-center gap-2 border-2 border-line bg-background px-3 text-foreground',
        'hover:bg-surface-hover active:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        !pressed && 'border-dashed',
        className,
      )}
      {...props}
    >
      {/* 種類ごとの「！」の形は決まっていないので、どの種類も同じ「！」を表示し、横に出す名前で見分ける */}
      <span aria-hidden="true" className={cn('text-3xl leading-none font-bold', !pressed && 'text-muted-foreground')}>
        ！
      </span>
      <span className="text-sm">{bikkuriKinds[variant]}</span>
    </button>
  )
}
