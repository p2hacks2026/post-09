import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

type BackButtonProps = Omit<ComponentProps<'button'>, 'children'>

/** 1 つ前のステップや画面に戻るボタン。矢印のアイコンだけを表示する */
export function BackButton({ className, type = 'button', 'aria-label': ariaLabel = '戻る', ...props }: BackButtonProps) {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      className={cn(
        'inline-flex size-11 items-center justify-center text-foreground',
        'hover:bg-surface-hover active:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6 fill-none stroke-current"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
      </svg>
    </button>
  )
}
