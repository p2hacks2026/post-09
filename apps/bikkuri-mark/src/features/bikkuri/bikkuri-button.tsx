import type { ComponentProps } from 'react'

type BikkuriButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** びっくりの種類の名前。ボタンの下に表示し、読み上げの名前にもなる（例: 危ないよ） */
  label: string
}

/** びっくりの種類を 1 つ選んで確定するボタン。「！」の形は仮 */
export function BikkuriButton({ label, className, type = 'button', ...props }: BikkuriButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex size-28 flex-col items-center justify-center gap-1 border-2 border-line bg-background text-foreground',
        'hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-50',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <span aria-hidden="true" className="text-5xl leading-none font-bold">
        ！
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </button>
  )
}
