import type { ComponentProps } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'
import { Bikkuri } from './bikkuri'
import { bikkuriDescriptions, bikkuriKinds } from './bikkuri-kinds'

type BikkuriButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** びっくりの種類 */
  variant: MarkKind
}

/** びっくりの種類を 1 つ選んで確定するボタン。白いカードに、種類ごとに違う顔の「！」と、種類の名前と説明を出す */
export function BikkuriButton({ variant, className, type = 'button', ...props }: BikkuriButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex h-[150px] w-28 flex-col items-center justify-center rounded-2xl bg-surface text-foreground shadow-overlay [--bikkuri-size:100px]',
        // 低い画面では「！」を縮め、地図の高さを残す
        '[@media(max-height:740px)]:h-[106px] [@media(max-height:740px)]:[--bikkuri-size:60px]',
        'transition-transform duration-(--duration-interaction) active:translate-y-0.5 motion-reduce:transition-none',
        'hover:bg-surface-hover active:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <Bikkuri kind={variant} size="var(--bikkuri-size)" />
      <span className="mt-1 text-label font-bold">{bikkuriKinds[variant]}！</span>
      <span className="text-caption font-bold tracking-tighter whitespace-nowrap">{bikkuriDescriptions[variant]}</span>
    </button>
  )
}
