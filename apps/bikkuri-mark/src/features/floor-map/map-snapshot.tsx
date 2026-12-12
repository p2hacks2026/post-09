import type { MapRef } from '@vis.gl/react-maplibre'
import type { MarkKind } from '@shared/entity/mark/mark'
import { PinShape, STICKER_SIZE } from './floor-pin'

/** ある時点の地図の絵と、その中でのびっくりの位置（px） */
export type MapSnapshotData = { image: HTMLCanvasElement; kind: MarkKind; pin: { x: number; y: number } }

/** いま表示している地図を写し取る。地図を別の画面で作り直す間、見えていた地図を表示し続けるために使う */
export function takeMapSnapshot(map: MapRef, kind: MarkKind, position: [number, number]): MapSnapshotData {
  const source = map.getCanvas()
  const image = document.createElement('canvas')
  image.width = source.width
  image.height = source.height
  // WebGL の描画結果は次の合成で捨てられるので、その場で描き直した直後に写す
  map.getMap().redraw()
  image.getContext('2d')?.drawImage(source, 0, 0)
  return { image, kind, pin: map.project(position) }
}

/** 写し取った地図を、同じ大きさの地図の枠いっぱいに表示する */
export function MapSnapshot({ image, kind, pin }: MapSnapshotData) {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <div ref={(el) => el?.replaceChildren(image)} className="absolute inset-0 *:size-full" />
      <span className="absolute -translate-x-1/2 -translate-y-full" style={{ left: pin.x, top: pin.y + STICKER_SIZE / 2 }}>
        <PinShape kind={kind} />
      </span>
    </div>
  )
}
