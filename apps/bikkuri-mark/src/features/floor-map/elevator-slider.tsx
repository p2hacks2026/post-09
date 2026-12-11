import { useEffect, useMemo, useRef, useState } from 'react'
import { durationMs } from '@app/lib/duration'
import { cn } from '@app/lib/utils'

const STOP_HEIGHT = 44
/** 棟の境目のすき間（px）。間に横線を引く */
const GAP = 16
/** かごが閉じているとき、左右の扉を外へ動かして開ける距離（px）。開くと、扉の端がかごの外に隠れる */
const DOOR_TRAVEL = 11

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
 * 階を選ぶと、かごの扉が閉まり、閉まったまま行き先の階へ動き、着いたら開く。
 * 棟をまたぐときは、つまみがいったん消えてから行き先の棟に現れ、乗り換えたことを示す
 */
export function ElevatorSlider<T extends string>({ groups, labels, value, onChange, className }: ElevatorSliderProps<T>) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  // かごがいる階と扉の状態。選んだ階（value）に着くまでの間は、value と違う
  const [carFloor, setCarFloor] = useState(value)
  const [door, setDoor] = useState<'open' | 'closed'>('open')
  // 扉が開閉する時間、かごが階の間を動く時間、つまみが消えて現れる時間
  const { doorMs, moveMs, fadeMs } = useMemo(() => ({ doorMs: durationMs('interaction'), moveMs: durationMs('move'), fadeMs: durationMs('fade') }), [])

  // 選んだ階が変わったその描画で、扉と、動きを減らす設定でのかごの位置を決める。
  // effect の本体で setState を呼ぶと、react-hooks/set-state-in-effect に触れ、タイマーに移すと描画がまとまって途中の状態が消える
  const [seenValue, setSeenValue] = useState(value)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (value !== seenValue) {
    setSeenValue(value)
    if (reduceMotion) setCarFloor(value)
    setDoor(value === carFloor || reduceMotion ? 'open' : 'closed')
  }

  // 動いている途中でも、いまのかごの位置から行き先を変える。すでにその階にいるときは動かさず、扉だけ開ける
  const carRef = useRef(value)
  useEffect(() => {
    if (value === carRef.current || reduceMotion) {
      carRef.current = value
      return
    }
    const arrive = () => {
      carRef.current = value
      setCarFloor(value)
    }
    // 扉を開けるタイマーは、かごが着いてから作る。最初から作ると、遅い環境で 2 つのタイマーが続けて動き、
    // 1 回の描画にまとまって、途中の状態（閉まったまま着いた）が画面に出ない
    let open: ReturnType<typeof setTimeout> | undefined
    const move = setTimeout(() => {
      arrive()
      open = setTimeout(() => setDoor('open'), moveMs)
    }, doorMs)
    return () => {
      clearTimeout(move)
      clearTimeout(open)
    }
  }, [value, reduceMotion, doorMs, moveMs])

  // 下からの位置（px）。棟の境目にはすき間がある
  const stops = groups.flatMap((floors, g) =>
    floors.map((floor, i) => {
      const before = groups.slice(0, g).reduce((n, f) => n + f.length, 0)
      return { floor, group: g, bottom: (before + i) * STOP_HEIGHT + g * GAP }
    }),
  )
  const height = stops.length * STOP_HEIGHT + (groups.length - 1) * GAP
  const current = stops.find((s) => s.floor === carFloor)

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
    <div role="group" aria-label="階" data-door={door} data-car-floor={carFloor} className={cn('flex touch-none select-none gap-2 rounded-lg bg-surface p-1 shadow-raised', className)}>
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
          const carStop = active && current ? current : entry
          return (
            <div key={floors.join()}>
              {/* エレベーターの昇降路 */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 border-x-2 border-line bg-shaft"
                style={{ bottom: first.bottom, height: last.bottom + STOP_HEIGHT - first.bottom }}
              />
              {/* 階の境目の線 */}
              {groupStops.slice(1).map((stop) => (
                <div
                  key={stop.floor}
                  aria-hidden="true"
                  className="absolute inset-x-0 h-px bg-line"
                  style={{ bottom: stop.bottom }}
                />
              ))}
              {/*
                エレベーターのかご。白い箱に、橙の扉が左右から閉まる。階の名前（ボタン）より手前に置き、
                かごが動いて場所を空けたときに、その階の名前が見えるようにする。操作はかごを通り抜けて、下の名前に届く
              */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[5px] z-20 overflow-hidden rounded-sm bg-surface shadow-marker"
                style={{
                  height: STOP_HEIGHT - 4,
                  bottom: knobBottom + 2,
                  opacity: active ? 1 : 0,
                  // 消えるのを待ってから現れる
                  transition: active
                    ? `opacity ${fadeMs}ms ${fadeMs}ms, bottom ${moveMs}ms ease-out`
                    : `opacity ${fadeMs}ms, bottom 0ms ${fadeMs}ms`,
                }}
              >
                {/* かごの中の階の名前。扉が閉まると扉に隠れる */}
                <span className="absolute inset-0 flex items-center justify-center text-label font-bold text-foreground">
                  {labels[carStop.floor]}
                </span>
                {(['left', 'right'] as const).map((side) => (
                  <span
                    key={side}
                    className="absolute top-0 h-full w-[19px] bg-primary transition-transform ease-out motion-reduce:transition-none"
                    style={{
                      [side]: 0,
                      transitionDuration: `${doorMs}ms`,
                      transform: door === 'open' ? `translateX(${side === 'left' ? -DOOR_TRAVEL : DOOR_TRAVEL}px)` : 'none',
                    }}
                  />
                ))}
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
        {/* 階の名前は昇降路の中に出す。スライダーの幅を昇降路の分だけに抑えるため */}
        {stops.map((stop) => (
          <button
            key={stop.floor}
            type="button"
            aria-pressed={stop.floor === value}
            onClick={() => onChange(stop.floor)}
            className={cn(
              'absolute inset-x-0 z-10 flex items-center justify-center text-label',
              // かごに隠れる階でも、キーボードのフォーカスの輪は見えるよう、かごより手前に出す
              'focus-visible:z-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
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
