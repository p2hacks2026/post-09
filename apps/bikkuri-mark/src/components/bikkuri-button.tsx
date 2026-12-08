import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@app/lib/utils'

// 種類ごとの「！」の形は決まっていないので、どの種類も同じ「！」を表示する
const kinds = {
  abunai: { label: '危ないよ', mark: '！' },
  kaiketsu: { label: 'かいけつして', mark: '！' },
} satisfies Record<string, { label: string; mark: ReactNode }>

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
      aria-label={kind.label}
      className={cn(
        'inline-flex size-28 items-center justify-center border-2 border-line bg-background text-foreground',
        'hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="text-5xl leading-none font-bold">
        {kind.mark}
      </span>
    </button>
  )
}
