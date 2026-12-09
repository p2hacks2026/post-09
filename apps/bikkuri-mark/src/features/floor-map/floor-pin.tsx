import { cn } from '@app/lib/utils'

/** 「！」の下の点の直径（px）。点の中心がピンの座標になるよう、地図に置くときにこの半分だけ下にずらす */
export const PIN_DOT_SIZE = 10

type FloorPinProps = {
  /** 読み上げの名前 */
  label: string
  className?: string
}

/** 地図に置く「！」の形のピン。「！」の下の点が場所を指す */
export function FloorPin({ label, className }: FloorPinProps) {
  return (
    <span role="img" aria-label={label} className={cn('flex flex-col items-center gap-1', className)}>
      <span className="block h-9 w-2.5 rounded-sm border-2 border-foreground bg-foreground" />
      <span
        style={{ width: PIN_DOT_SIZE, height: PIN_DOT_SIZE }}
        className="block rounded-full border-2 border-foreground bg-foreground"
      />
    </span>
  )
}
