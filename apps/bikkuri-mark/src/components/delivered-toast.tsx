import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

type DeliveredToastProps = Omit<ComponentProps<'p'>, 'children'>

/** 登録したびっくりが事務局に届くことを伝えるトースト。登録した直後の閲覧画面に出す */
export function DeliveredToast({ className, ...props }: DeliveredToastProps) {
  return (
    <p
      role="status"
      className={cn(
        'inline-flex h-[46px] items-center gap-3 rounded-[14px] whitespace-nowrap bg-primary px-4 text-body-s font-bold text-foreground',
        'shadow-[0_4px_12px_rgba(0,0,0,0.14)]',
        className,
      )}
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 22 22"
        className="size-[22px] fill-none stroke-foreground"
        strokeWidth={1.83}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2.75" y="5.04" width="16.5" height="11.92" rx="2" />
        <path d="m3.2 6.4 7.8 5.5 7.8-5.5" />
      </svg>
      事務局にお届けします！
    </p>
  )
}
