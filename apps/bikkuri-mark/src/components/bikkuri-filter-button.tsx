import { useId, type ComponentProps } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'
import { BikkuriMark } from './bikkuri-shape'
import { bikkuriKinds, bikkuriMarkFills } from './bikkuri-kinds'

type BikkuriFilterButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-pressed'> & {
  /** びっくりの種類 */
  variant: MarkKind
  /** その種類を表示しているか */
  pressed: boolean
  /** その種類のシールの数 */
  count: number
}

/** 表示しているときの地の色 */
const tones = {
  abunai: 'bg-kind-abunai-soft',
  tsukaenai: 'bg-kind-tsukaenai-soft',
  magirawashii: 'bg-kind-magirawashii-soft',
} as const satisfies Record<MarkKind, string>

/** びっくりの種類と数を示し、押すたびにその種類の表示と非表示を切り替えるチップ */
export function BikkuriFilterButton({ variant, pressed, count, className, type = 'button', ...props }: BikkuriFilterButtonProps) {
  const countId = useId()
  return (
    <button
      type={type}
      aria-pressed={pressed}
      aria-describedby={countId}
      className={cn(
        'inline-flex h-[34px] items-center justify-center gap-1 rounded-full px-2 text-label whitespace-nowrap text-foreground',
        'shadow-raised',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        pressed ? tones[variant] : 'bg-surface',
        className,
      )}
      {...props}
    >
      <BikkuriMark className={pressed ? bikkuriMarkFills[variant] : 'fill-muted-foreground'} />
      <span className="font-bold">{bikkuriKinds[variant]}</span>
      {/* 数は見た目では名前の横に出し、読み上げでは名前に含めず、補足（aria-describedby）として読む。補足の要素は、隠れていても読まれる */}
      <span aria-hidden="true">{count}</span>
      <span id={countId} hidden>
        {count} 件
      </span>
    </button>
  )
}
