import type { ComponentProps, ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'

// 種類ごとの「！」の形は決まっていないので、どの種類も同じ「！」を表示し、下に出す名前で見分ける
const kinds = {
  abunai: { label: '危ないよ', mark: '！' },
  kaiketsu: { label: 'かいけつして', mark: '！' },
} satisfies Record<MarkKind, { label: string; mark: ReactNode }>

type BikkuriButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** びっくりの種類 */
  variant: keyof typeof kinds
}

/** びっくりの種類を 1 つ選んで確定するボタン */
export function BikkuriButton({ variant, className, type = 'button', ...props }: BikkuriButtonProps) {
  const kind = kinds[variant]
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
      <span aria-hidden="true" className="text-5xl leading-none font-bold">
        {kind.mark}
      </span>
      <span className="text-xs text-muted-foreground">{kind.label}</span>
    </button>
  )
}
