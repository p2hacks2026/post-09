import { Marker, type MapRef } from '@vis.gl/react-maplibre'
import { useEffect, useRef } from 'react'
import type { BikkuriKind } from '@app/components/bikkuri-kinds'
import { BikkuriMarker } from './bikkuri-marker'
import { FloorMap } from './floor-map'
import { floorPadding } from './floor-padding'
import { STICKER_SIZE } from './floor-pin'
import { floorBounds, type FloorId } from './floors'

/** 開いたマーカーを地図に収めるときに、地図の端から空ける幅（px） */
const OPEN_MARGIN = 8

/**
 * 範囲が、枠から余白を除いた内側からはみ出す量。はみ出さなければ 0、手前にはみ出すと負になる
 * @param start 範囲の始まり（px）
 * @param end 範囲の終わり（px）
 * @param frameStart 枠の始まり（px）
 * @param frameEnd 枠の終わり（px）
 * @returns はみ出す量（px）
 */
function overflow(start: number, end: number, frameStart: number, frameEnd: number) {
  if (start < frameStart + OPEN_MARGIN) return start - (frameStart + OPEN_MARGIN)
  if (end > frameEnd - OPEN_MARGIN) return end - (frameEnd - OPEN_MARGIN)
  return 0
}

/**
 * 開いたマーカーは上と左右に広がり、地図の端では切れてコメントが読めなくなるので、地図を動かして収める
 * @param map 地図
 * @param marker 開いたマーカーの要素
 */
function fitInside(map: MapRef | null, marker: HTMLElement | null) {
  if (!map || !marker) return
  const frame = map.getContainer().getBoundingClientRect()
  const box = marker.getBoundingClientRect()
  const dx = overflow(box.left, box.right, frame.left, frame.right)
  const dy = overflow(box.top, box.bottom, frame.top, frame.bottom)
  if (dx !== 0 || dy !== 0) map.panBy([dx, dy], { duration: 300 })
}

/** 地図に表示する、登録されたびっくり */
export type ViewingMark = {
  id: string
  floor: FloorId
  /** [経度, 緯度] */
  position: [number, number]
  kind: BikkuriKind
  comment: string
}

type ViewingMapProps = {
  /** 表示する階 */
  floor: FloorId
  /** 表示するびっくり。表示中の階のものだけを地図に置く */
  marks: ViewingMark[]
  /** 開いているびっくりの ID。null ならどれも開いていない */
  openId: string | null
  /** スライダーで階を選んだときに呼ぶ */
  onFloorChange: (floor: FloorId) => void
  /** マーカーを開いたときはその ID を、閉じたときは null を渡す */
  onOpenChange: (id: string | null) => void
  className?: string
}

/**
 * 登録されたびっくりを見る地図（#10）。マーカーをタップすると開いてコメントを表示し、同時に開けるのは 1 つ。
 * 状態は使う側が持つ。階をスライダーで切り替えると、開いていたマーカーを閉じる
 */
export function ViewingMap({ floor, marks, openId, onFloorChange, onOpenChange, className }: ViewingMapProps) {
  const mapRef = useRef<MapRef>(null)
  const openRef = useRef<HTMLDivElement>(null)

  // 状態を外で持つので、階が変わったら、地図をその階の全体に合わせる
  useEffect(() => {
    mapRef.current?.fitBounds(floorBounds(floor), { padding: floorPadding(true), duration: 300 })
  }, [floor])

  // 開いたマーカーは四角が広がる途中なので、広がり終わってから大きさを測って収める。動きを止める設定では、すぐに収める。
  // 初期表示で開いているときは、地図の初期化が終わる前に測っても位置が定まっていないので、onLoad でも収める
  useEffect(() => {
    const marker = openRef.current
    if (!marker) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fitInside(mapRef.current, marker)
      return
    }
    const onEnd = (e: TransitionEvent) => {
      if (e.propertyName === 'height') fitInside(mapRef.current, marker)
    }
    marker.addEventListener('transitionend', onEnd)
    return () => marker.removeEventListener('transitionend', onEnd)
  }, [openId])

  return (
    <FloorMap
      floor={floor}
      onFloorChange={(next) => {
        onFloorChange(next)
        onOpenChange(null)
      }}
      onLoad={() => fitInside(mapRef.current, openRef.current)}
      onResize={() => mapRef.current?.fitBounds(floorBounds(floor), { padding: floorPadding(true), duration: 0 })}
      mapRef={mapRef}
      className={className}
    >
      {marks
        .filter((mark) => mark.floor === floor)
        .map((mark) => {
          const open = mark.id === openId
          return (
            <Marker
              key={mark.id}
              longitude={mark.position[0]}
              latitude={mark.position[1]}
              anchor="bottom"
              // シールの丸の半径だけ下げ、丸の中心を座標に合わせる
              offset={[0, STICKER_SIZE / 2]}
              // 開いたマーカーがほかのマーカーの下に隠れないよう、前に出す
              style={{ zIndex: open ? 1 : 0 }}
            >
              <div ref={open ? openRef : undefined}>
                <BikkuriMarker kind={mark.kind} comment={mark.comment} open={open} onToggle={() => onOpenChange(open ? null : mark.id)} />
              </div>
            </Marker>
          )
        })}
    </FloorMap>
  )
}
