import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

type StepIndicatorProps<Step extends string> = Omit<ComponentProps<'div'>, 'children'> & {
  /** ステップの名前を進む順に並べたもの。名前は表示せず、今のステップを指すためだけに使う */
  steps: readonly [Step, ...Step[]]
  /** 今のステップの名前。`steps` のどれか */
  current: NoInfer<Step>
}

/** いまどのステップにいるかを、ステップの数だけ並べた「！」で表す */
// NoInfer がないと、steps にない current の値まで Step に含めて推論し、型の検査を通ってしまう
export function StepIndicator<const Step extends string>({
  steps,
  current,
  className,
  ...props
}: StepIndicatorProps<Step>) {
  const position = steps.indexOf(current) + 1
  return (
    <div
      role="img"
      aria-label={`${steps.length} ステップ中 ${position} 番目`}
      className={cn('inline-flex items-end gap-4', className)}
      {...props}
    >
      {steps.map((step, index) => (
        <StepMark key={step} reached={index < position} />
      ))}
    </div>
  )
}

// 白抜きの「！」は文字では作れないので、棒と点を SVG で描く
function StepMark({ reached }: { reached: boolean }) {
  return (
    <svg
      viewBox="0 0 12 40"
      aria-hidden="true"
      className={cn('h-10 w-3', reached ? 'fill-foreground stroke-none' : 'fill-background stroke-line')}
      strokeWidth={1.5}
    >
      <rect x="1" y="1" width="10" height="26" />
      <rect x="1" y="30" width="10" height="9" />
    </svg>
  )
}
