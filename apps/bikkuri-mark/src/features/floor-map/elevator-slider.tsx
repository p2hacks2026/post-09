import { useEffect, useRef, useState } from 'react'
import { cn } from '@app/lib/utils'

const STOP_HEIGHT = 44
/** 棟の境目のすき間（px）。間に横線を引く */
const GAP = 16
const FADE_MS = 150
/** かごが滑る時間（ms）。扉はこの時間のあとに開く */
const TRAVEL_MS = 200

type ElevatorSliderProps<T extends string> = {
  /** 棟ごとの階。棟も階も下から順に並べる。エレベーターは棟ごとに分かれている */
  groups: readonly (readonly T[])[]
  /** 階の表示名 */
  labels: Record<T, string>
  /** 表示している階 */
  value: T
  /** 階を選んだときに呼ぶ */
  onChange: (floor: T) => void
  className?: string | undefined
}

/**
 * エレベーターの形のつまみで階を選ぶ縦のスライダー。いま何階を表示しているかを示す。
 * 棟をまたぐときは、つまみがいったん消えてから行き先の棟に現れ、乗り換えたことを示す
 */
export function ElevatorSlider<T extends string>({ groups, labels, value, onChange, className }: ElevatorSliderProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  // かごが着いた階。value と違う間は動いているので、扉を閉じる
  const [arrived, setArrived] = useState(value)
  const doorsClosed = arrived !== value

  useEffect(() => {
    const id = setTimeout(() => setArrived(value), TRAVEL_MS)
    return () => clearTimeout(id)
  }, [value])

  // 下からの位置（px）。棟の境目にはすき間がある
  const stops = groups.flatMap((floors, g) =>
    floors.map((floor, i) => {
      const before = groups.slice(0, g).reduce((n, f) => n + f.length, 0)
      return { floor, group: g, bottom: (before + i) * STOP_HEIGHT + g * GAP }
    }),
  )
  const height = stops.length * STOP_HEIGHT + (groups.length - 1) * GAP
  const current = stops.find((s) => s.floor === value)

  // ドラッグしている間、指の高さに一番近い階を選ぶ
  const selectAt = (clientY: number) => {
    const track = trackRef.current
    if (!track) return
    const fromBottom = track.getBoundingClientRect().bottom - clientY
    const nearest = stops.reduce((a, b) =>
      Math.abs(fromBottom - (a.bottom + STOP_HEIGHT / 2)) <= Math.abs(fromBottom - (b.bottom + STOP_HEIGHT / 2)) ? a : b,
    )
    if (nearest.floor !== value) onChange(nearest.floor)
  }

  return (
    <div role="group" aria-label="階" className={cn('flex touch-none select-none gap-2', className)}>
      <div
        ref={trackRef}
        className="relative w-12"
        style={{ height }}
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
        {groups.map((floors, g) => {
          const groupStops = stops.filter((s) => s.group === g)
          const first = groupStops[0]
          const last = groupStops[groupStops.length - 1]
          if (!first || !last) return null
          const active = current?.group === g
          // 棟ごとにつまみを持つ。ほかの棟にいる間は消しておき、入ってくる端の階で待たせる
          const entry = g === 0 ? last : first
          const knobBottom = active && current ? current.bottom : entry.bottom
          return (
            <div key={floors.join()}>
              {/* エレベーターの昇降路 */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 border-x-2 border-line"
                style={{ bottom: first.bottom, height: last.bottom + STOP_HEIGHT - first.bottom }}
              />
              {/* エレベーターのかご。動いている間は扉の合わせ目の線を出して閉じ、着いたら線を消して開く */}
              <div
                aria-hidden="true"
                data-doors={active ? (doorsClosed ? 'closed' : 'open') : undefined}
                className="absolute inset-x-1 flex justify-center border-2 border-foreground bg-background"
                style={{
                  height: STOP_HEIGHT - 8,
                  bottom: knobBottom + 4,
                  opacity: active ? 1 : 0,
                  // 消えるのを待ってから現れる
                  transition: active
                    ? `opacity ${FADE_MS}ms ${FADE_MS}ms, bottom ${TRAVEL_MS}ms`
                    : `opacity ${FADE_MS}ms, bottom 0ms ${FADE_MS}ms`,
                }}
              >
                {doorsClosed && <div className="my-1 w-px bg-foreground" />}
              </div>
            </div>
          )
        })}
        {/* 棟の境目の横線 */}
        {groups.slice(1).map((floors, i) => {
          const firstOfGroup = stops.find((s) => s.floor === floors[0])
          if (!firstOfGroup) return null
          return (
            <div
              key={floors.join()}
              aria-hidden="true"
              className="absolute -inset-x-1 h-0.5 bg-line"
              style={{ bottom: firstOfGroup.bottom - GAP / 2 - 1, zIndex: i }}
            />
          )
        })}
        {/* 階の名前は昇降路の中に出し、かごの上に重ねる。スライダーの幅を昇降路の分だけに抑えるため */}
        {stops.map((stop) => (
          <button
            key={stop.floor}
            type="button"
            aria-pressed={stop.floor === value}
            onClick={() => onChange(stop.floor)}
            className={cn(
              'absolute inset-x-0 z-10 flex items-center justify-center text-sm',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              stop.floor === value ? 'font-bold text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
            style={{ height: STOP_HEIGHT, bottom: stop.bottom }}
          >
            {labels[stop.floor]}
          </button>
        ))}
      </div>
    </div>
  )
}
