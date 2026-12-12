import { PinShape, STICKER_SIZE } from './floor-pin'
import type { MapSnapshotData } from './take-map-snapshot'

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
