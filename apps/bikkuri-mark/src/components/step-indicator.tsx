import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

type StepIndicatorProps<Step extends string> = Omit<ComponentProps<'div'>, 'children'> & {
  /** ステップの名前を進む順に並べたもの。名前は表示せず、完了したステップを指すためだけに使う */
  steps: readonly [Step, ...Step[]]
  /** 最後に完了したステップの名前。`steps` のどれか。まだ 1 つも完了していなければ `null` */
  completed: NoInfer<Step> | null
}

/** ステップがいくつ完了したかを、ステップの数だけ並べた「！」で表す */
// NoInfer がないと、steps にない completed の値まで Step に含めて推論し、型の検査を通ってしまう
export function StepIndicator<const Step extends string>({
  steps,
  completed,
  className,
  ...props
}: StepIndicatorProps<Step>) {
  const completedCount = completed === null ? 0 : steps.indexOf(completed) + 1
  return (
    <div
      role="img"
      aria-label={`${steps.length} ステップ中 ${completedCount} ステップ完了`}
      className={cn('inline-flex items-end gap-4', className)}
      {...props}
    >
      {steps.map((step, index) => (
        <StepMark key={step} done={index < completedCount} />
      ))}
    </div>
  )
}

// 白抜きの「！」は文字では作れないので、棒と点を SVG で描く
function StepMark({ done }: { done: boolean }) {
  return (
    <svg
      viewBox="0 0 12 40"
      aria-hidden="true"
      className={cn('h-10 w-3 transition-[fill,stroke] duration-(--duration-fade) motion-reduce:transition-none', done ? 'fill-foreground stroke-none' : 'fill-background stroke-line')}
      strokeWidth={1.5}
    >
      <rect x="1" y="1" width="10" height="26" />
      <rect x="1" y="30" width="10" height="9" />
    </svg>
  )
}
