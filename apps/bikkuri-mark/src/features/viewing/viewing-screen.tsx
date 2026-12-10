import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { markKinds, type MarkKind } from '@shared/entity/mark/mark'
import { apiClient } from '@app/api/client'
import { BikkuriFilterButton } from '@app/components/bikkuri-filter-button'
import type { FloorId } from '@app/features/floor-map/floors'
import { ViewingMap, type ViewingMark } from '@app/features/floor-map/viewing-map'

type ViewingScreenProps = {
  /** 開いているびっくりのシールの ID。URL の `?mark=<ID>`。初期表示の階もこれで決める */
  mark: string | undefined
}

/** 登録されたびっくりを地図で見る画面（docs/spec/画面/閲覧画面.md） */
export function ViewingScreen({ mark }: ViewingScreenProps) {
  const [marks, setMarks] = useState<ViewingMark[]>([])
  // 取得するまでは本部棟の 1 階を出し、取得したら mark のシールの階に切り替える
  const [floor, setFloor] = useState<FloorId>('1')
  const navigate = useNavigate()
  useEffect(() => {
    let ignore = false
    const load = async () => {
      try {
        const res = await apiClient.api.v1.marks.$get()
        if (!res.ok) throw new Error(`GET /api/v1/marks: ${res.status}`)
        const { marks: loaded } = await res.json()
        if (ignore) return
        setMarks(loaded)
        const initial = loaded.find((m) => m.id === mark)
        if (initial) setFloor(initial.floor)
      } catch {
        if (!ignore) void navigate({ to: '/errors/$kind', params: { kind: 'unavailable' }, replace: true })
      }
    }
    void load()
    return () => {
      ignore = true
    }
    // 一覧は開いたときに 1 度だけ取得する。mark はマーカーを開くたびに変わるので、取得し直さない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // 開いているびっくりは URL の mark に持たせ、画面の状態と URL を食い違わせない
  const openId = mark ?? null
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
