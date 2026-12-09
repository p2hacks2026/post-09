import { useRef } from 'react'
import { cn } from '@app/lib/utils'

const STOP_HEIGHT = 44

type ElevatorSliderProps<T extends string> = {
  /** 階の一覧。下の階から順に並べる */
  floors: readonly T[]
  /** 階の表示名 */
  labels: Record<T, string>
  /** 表示している階 */
  value: T
  /** 階を選んだときに呼ぶ */
  onChange: (floor: T) => void
  className?: string
}

/** エレベーターの形のつまみで階を選ぶ縦のスライダー。いま何階を表示しているかを示す */
export function ElevatorSlider<T extends string>({ floors, labels, value, onChange, className }: ElevatorSliderProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const index = floors.indexOf(value)

  // つまみをドラッグしている間、指の高さに一番近い階を選ぶ
  const selectAt = (clientY: number) => {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    const fromBottom = rect.bottom - clientY
    const i = Math.min(floors.length - 1, Math.max(0, Math.floor(fromBottom / STOP_HEIGHT)))
    const next = floors[i]
    if (next !== undefined && next !== value) onChange(next)
  }

  return (
    <div
      role="group"
      aria-label="階"
      className={cn('flex touch-none select-none items-stretch gap-2', className)}
    >
      <div
        ref={trackRef}
        className="relative w-12 border-x-2 border-line"
        style={{ height: STOP_HEIGHT * floors.length }}
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          selectAt(e.clientY)
        }}
        onPointerMove={(e) => {
          if (dragging.current) selectAt(e.clientY)
        }}
        onPointerUp={() => {
          dragging.current = false
        }}
        onPointerCancel={() => {
          dragging.current = false
        }}
      >
        {/* エレベーターのかご。扉の合わせ目の線を描く */}
        <div
          aria-hidden="true"
          className="absolute inset-x-1 flex justify-center border-2 border-foreground bg-background transition-[bottom] duration-200"
          style={{ height: STOP_HEIGHT - 8, bottom: index * STOP_HEIGHT + 4 }}
        >
          <div className="my-1 w-px bg-foreground" />
        </div>
      </div>
      <div className="flex flex-col-reverse">
        {floors.map((floor) => (
          <button
            key={floor}
            type="button"
            aria-pressed={floor === value}
            onClick={() => onChange(floor)}
            className={cn(
              'flex items-center px-2 text-sm',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              floor === value ? 'font-bold text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
            style={{ height: STOP_HEIGHT }}
          >
            {labels[floor]}
          </button>
        ))}
      </div>
    </div>
  )
}
