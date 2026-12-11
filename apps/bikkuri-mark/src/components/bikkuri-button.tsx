import type { ComponentProps } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'
import { BikkuriShape } from './bikkuri-shape'
import { bikkuriKinds } from './bikkuri-kinds'

type BikkuriButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** びっくりの種類 */
  variant: MarkKind
}

/** びっくりの種類を 1 つ選んで確定するボタン。種類の色のシールの形で、下に種類の名前を出す */
export function BikkuriButton({ variant, className, type = 'button', ...props }: BikkuriButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex size-28 flex-col items-center gap-0 rounded-xl pt-[7px] text-foreground',
        'hover:bg-surface-hover active:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <BikkuriShape kind={variant} sticker />
      <span className="text-[14px] leading-4 font-bold">{bikkuriKinds[variant]}</span>
    </button>
  )
}
