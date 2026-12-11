import { useId, type ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

type BackButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** 橙の背景の上に置くとき、白にする */
  light?: boolean
}

/** 1 つ前のステップや画面に戻るボタン。矢印のアイコンと「BACK」を表示する */
export function BackButton({ light = false, className, type = 'button', 'aria-label': ariaLabel = '戻る', ...props }: BackButtonProps) {
  const gradientId = useId()
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      className={cn(
        'inline-flex h-11 items-center gap-1 rounded-lg px-1.5',
        'hover:bg-surface-hover active:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        className="size-5 fill-none"
        stroke={light ? 'white' : `url(#${gradientId})`}
        strokeWidth={1.83}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="var(--primary)" />
            <stop offset="1" stopColor="var(--primary-strong)" />
          </linearGradient>
        </defs>
        <path d="M7.5 11.67 3.33 7.5l4.17-4.17" />
        <path d="M3.33 7.5h8.75a4.58 4.58 0 0 1 0 9.17H9.17" />
      </svg>
      <span
        aria-hidden="true"
        className={cn('text-[14px] font-bold', light ? 'text-white' : 'bg-linear-to-b from-primary to-primary-strong bg-clip-text text-transparent')}
      >
        BACK
      </span>
    </button>
  )
}
