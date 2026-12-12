import { Marker, type MapRef } from '@vis.gl/react-maplibre'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { EDGE, OPEN_WIDTH } from '@app/components/bikkuri'
import { durationMs } from '@app/lib/duration'
import { cn } from '@app/lib/utils'
import { BikkuriMarker } from './bikkuri-marker'
import { FloorMap } from './floor-map'
import { SLIDER_SPACE, viewingPadding as padding } from './floor-padding'
import { useFloorTransition } from './use-floor-transition'
import { buildingBounds, buildingOf, type FloorId } from './floors'
import { DOT_CENTER } from './map-bikkuri'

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
 * 開いたマーカーは上と左右に広がり、地図の端では切れてコメントが読めなくなるので、地図を動かして収める。
 * 地図の右端には階のスライダーを重ねているので、右はスライダーの左端までを地図の内側とする。
 * 四角は広がる途中なので、画面の上の今の大きさは使わず、広がり終えたときの大きさを、中身の高さと開いた幅から計算する。
 * こうすると、四角が広がるのと同時に地図を動かせる
 * @param map 地図
 * @param marker 開いたマーカーの要素
 */
function fitInside(map: MapRef | null, marker: HTMLElement | null) {
  const body = marker?.querySelector<HTMLElement>('[data-pin-body]')
  const content = marker?.querySelector<HTMLElement>('[data-pin-content]')
  if (!map || !marker || !body || !content) return
  const frame = map.getContainer().getBoundingClientRect()
  const now = marker.getBoundingClientRect()
  // シールの丸の位置と、四角の中心の位置は、広げても変わらない。変わるのは四角の幅と高さだけ
  const center = (now.left + now.right) / 2
  const openHeight = content.offsetHeight + EDGE * 2
  const box = {
    left: center - OPEN_WIDTH / 2,
    right: center + OPEN_WIDTH / 2,
    top: now.bottom - (now.height - body.offsetHeight) - openHeight,
    bottom: now.bottom,
  }
  const dx = overflow(box.left, box.right, frame.left, frame.right - SLIDER_SPACE)
  const dy = overflow(box.top, box.bottom, frame.top, frame.bottom)
  if (dx !== 0 || dy !== 0) map.panBy([dx, dy], { duration: durationMs('expand') })
}

/** 地図に表示する、登録されたびっくり */
export type ViewingMark = {
  id: string
  floor: FloorId
  /** [経度, 緯度] */
  position: [number, number]
  kind: MarkKind
  comment: string
}

type ViewingMapProps = {
  /** 選んでいる階。地図は、エレベーターの動きに合わせてこの階に切り替わる */
  floor: FloorId
  /** 表示するびっくり。表示中の階のものだけを地図に置く */
  marks: ViewingMark[]
  /** 開いているびっくりの ID。null ならどれも開いていない */
  openId: string | null
  /** 指定すると、このびっくりを目立たせるため、ほかのマーカーを薄くする */
  highlightId?: string | null
  /** スライダーで階を選んだときに呼ぶ */
  onFloorChange: (floor: FloorId) => void
  /** マーカーを開いたときはその ID を、閉じたときは null を渡す */
  onOpenChange: (id: string | null) => void
  /** 地図を描き終えるまで、地図の代わりに見せるもの（MapSnapshot） */
  placeholder?: ReactNode
  className?: string
}

/**
 * 登録されたびっくりを見る地図（#10）。マーカーをタップすると開いてコメントを表示し、同時に開けるのは 1 つ。
 * 状態は使う側が持つ。階をスライダーで切り替えると、開いていたマーカーを閉じる
 */
export function ViewingMap({ floor, marks, openId, highlightId = null, onFloorChange, onOpenChange, placeholder, className }: ViewingMapProps) {
  const mapRef = useRef<MapRef>(null)
  const openRef = useRef<HTMLDivElement>(null)
  // 同じ棟の中で階を切り替えても地図が動かないよう、階ではなく棟のすべての階を合わせた範囲に収める。棟をまたいだときだけ収め直す
  const transition = useFloorTransition(floor)
  const { shownFloor, phase } = transition
  const building = buildingOf(shownFloor)
  // 棟の全体が収まる縮尺より小さくは縮小させない。範囲を収め直すたびに測り直す
  const [minZoom, setMinZoom] = useState<number>()

  /** 棟の全体を地図に収め、縮小の下限をその縮尺にする */
  const fitBuilding = () => {
    const map = mapRef.current
    const zoom = map?.cameraForBounds(buildingBounds(building), { padding })?.zoom
    if (!map || zoom === undefined) return
    // 下限を先に上げると、動き出す前に今の縮尺が下限まで引き上げられてしまうので、収め終えてから上げる
    setMinZoom(Math.min(zoom, map.getZoom()))
    map.once('moveend', () => setMinZoom(zoom))
    map.fitBounds(buildingBounds(building), { padding, duration: 0 })
  }

  useEffect(() => {
    // 図面が消えている間に棟が変わるので、動かさずに収め直す
    fitBuilding()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 棟が変わったときだけ収め直す
  }, [building])

  // 初期表示で開いているときは、地図の初期化が終わる前に測っても位置が定まっていないので、onLoad でも収める。
  // 一覧があとから届くと、openId が決まったあとにマーカーが置かれるので、置かれたときにも収める
  const openMarkPlaced = marks.some((mark) => mark.id === openId && mark.floor === shownFloor)
  useEffect(() => {
    fitInside(mapRef.current, openRef.current)
  }, [openId, openMarkPlaced])

  return (
    <FloorMap
      floor={floor}
      transition={transition}
      onFloorChange={(next) => {
        onFloorChange(next)
        onOpenChange(null)
      }}
      onLoad={() => {
        fitBuilding()
        fitInside(mapRef.current, openRef.current)
      }}
      onResize={fitBuilding}
      mapRef={mapRef}
      bounds={buildingBounds(building)}
      padding={padding}
      zoomable
      minZoom={minZoom}
      placeholder={placeholder}
      className={className}
    >
      {marks
        .filter((mark) => mark.floor === shownFloor)
        .map((mark) => {
          const open = mark.id === openId
          return (
            <Marker
              key={mark.id}
              longitude={mark.position[0]}
              latitude={mark.position[1]}
              anchor="bottom"
              // 丸の中心を座標に合わせる
              offset={[0, DOT_CENTER]}
              // 開いたマーカーがほかのマーカーの下に隠れないよう、前に出す
              style={{ zIndex: open ? 1 : 0 }}
            >
              <div
                ref={open ? openRef : undefined}
                // 消えていく階のマーカーは開かせない
                inert={shownFloor !== floor}
                className={cn(
                  'transition-opacity duration-(--duration-fade) motion-reduce:transition-none',
                  highlightId !== null && highlightId !== mark.id && 'opacity-50',
                  // 一覧が届いたときに、いきなり現れないようにする。目立たせるびっくりは、登録画面の地図から続けて見えているので除く
                  highlightId !== mark.id && 'starting:opacity-0',
                  phase === 'out' && 'opacity-0',
                )}
              >
                <BikkuriMarker kind={mark.kind} comment={mark.comment} open={open} onToggle={() => onOpenChange(open ? null : mark.id)} />
              </div>
            </Marker>
          )
        })}
    </FloorMap>
  )
}
