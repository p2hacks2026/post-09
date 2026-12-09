import type { ComponentProps } from 'react'
import { cn } from '@app/lib/utils'

/** 「！」の下の点の直径（px）。点の中心がピンの座標になるよう、地図に置くときにこの半分だけ下にずらす */
export const PIN_DOT_SIZE = 10

type FloorPinProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** 読み上げの名前 */
  label: string
  /** 選ばれているか */
  selected?: boolean
}

/** 地図に置く「！」の形のピン。「！」の下の点が場所を指す */
export function FloorPin({ label, selected = false, className, type = 'button', ...props }: FloorPinProps) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        'group flex flex-col items-center gap-1 p-1 text-foreground',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'block w-2.5 rounded-sm border-2 border-foreground transition-[height] duration-150',
          selected ? 'h-9 bg-foreground' : 'h-6 bg-background group-hover:bg-surface-hover',
        )}
      />
      <span
        aria-hidden="true"
        style={{ width: PIN_DOT_SIZE, height: PIN_DOT_SIZE }}
        className={cn('block rounded-full border-2 border-foreground', selected ? 'bg-foreground' : 'bg-background')}
      />
    </button>
  )
}
