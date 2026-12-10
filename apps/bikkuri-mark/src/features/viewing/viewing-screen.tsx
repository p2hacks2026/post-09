import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { markKinds, type MarkKind } from '@shared/entity/mark/mark'
import { BikkuriFilterButton } from '@app/components/bikkuri-filter-button'
import { floorBounds, type FloorId } from '@app/features/floor-map/floors'
import { ViewingMap, type ViewingMark } from '@app/features/floor-map/viewing-map'

/** 階の範囲の中の位置。x と y は、範囲の左下を 0、右上を 1 とした割合 */
function at(floor: FloorId, x: number, y: number): [number, number] {
  const [west, south, east, north] = floorBounds(floor)
  return [west + (east - west) * x, south + (north - south) * y]
}

// GET /api/v1/marks につなぐまでの間に合わせ。つなぐときは、この一覧を API から取得したものに置き換える
const sampleMarks: ViewingMark[] = [
  { id: 'pen', floor: '1', position: at('1', 0.3, 0.4), kind: 'abunai', comment: '油性ペンが置きっぱなしで、キャップが外れている' },
  { id: 'door', floor: '1', position: at('1', 0.8, 0.1), kind: 'kaiketsu', comment: 'ドアが重くて開けにくい' },
  { id: 'stairs', floor: '2', position: at('2', 0.5, 0.5), kind: 'kaiketsu', comment: '照明が暗くて、夜は足元がほとんど見えない' },
  { id: 'shelf', floor: '6', position: at('6', 0.5, 0.5), kind: 'abunai', comment: '棚の上の段ボールが今にも落ちそう' },
  { id: 'exit', floor: 'R', position: at('R', 0.5, 0.5), kind: 'kaiketsu', comment: '非常口の案内の明かりが消えている' },
]

type ViewingScreenProps = {
  /** 開いているびっくりのシールの ID。URL の `?mark=<ID>`。初期表示の階もこれで決める */
  mark: string | undefined
}

/** 登録されたびっくりを地図で見る画面（docs/spec/画面/閲覧画面.md） */
export function ViewingScreen({ mark }: ViewingScreenProps) {
  const marks = sampleMarks
  const [floor, setFloor] = useState<FloorId>(() => marks.find((m) => m.id === mark)?.floor ?? '1')
  // 開いているびっくりは URL の mark に持たせ、画面の状態と URL を食い違わせない
  const openId = mark ?? null
  const navigate = useNavigate()
  const setOpenId = (id: string | null) => {
    void navigate({ to: '/', search: id === null ? {} : { mark: id }, replace: true })
  }
  const [shownKinds, setShownKinds] = useState<ReadonlySet<MarkKind>>(() => new Set(markKinds))
  const toggleKind = (kind: MarkKind) => {
    const next = new Set(shownKinds)
    if (next.has(kind)) {
      next.delete(kind)
      if (marks.find((m) => m.id === openId)?.kind === kind) setOpenId(null)
    } else {
      next.add(kind)
    }
    setShownKinds(next)
  }

  return (
    <main className="flex h-dvh flex-col gap-4 p-4">
      <div className="flex gap-2">
        {markKinds.map((kind) => (
          <BikkuriFilterButton key={kind} variant={kind} pressed={shownKinds.has(kind)} onClick={() => toggleKind(kind)} className="flex-1" />
        ))}
      </div>
      <ViewingMap
        floor={floor}
        marks={marks.filter((m) => shownKinds.has(m.kind))}
        openId={openId}
        onFloorChange={setFloor}
        onOpenChange={setOpenId}
        className="h-auto min-h-0 flex-1"
      />
    </main>
  )
}
