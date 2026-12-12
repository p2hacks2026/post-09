import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { markKinds, type MarkKind } from '@shared/entity/mark/mark'
import { apiClient } from '@app/api/client'
import { BikkuriFilterButton } from '@app/components/bikkuri-filter-button'
import { DeliveredToast } from '@app/components/delivered-toast'
import { Logo } from '@app/components/logo'
import type { FloorId } from '@app/features/floor-map/floors'
import { MapFrame } from '@app/features/floor-map/map-frame'
import { ViewingMap, type ViewingMark } from '@app/features/floor-map/viewing-map'
import { cn } from '@app/lib/utils'
import { clearJustRegistered, isJustRegistered } from './just-registered'

/** 登録した直後に、導入（橙の背景とトースト）を見せる時間（ms） */
const INTRO_MS = 800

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
  // 登録した直後だけ、橙の背景とトーストを見せてから、通常の画面に切り替える
  const [intro, setIntro] = useState(() => isJustRegistered(mark))
  useEffect(() => {
    if (!intro) return
    const timer = setTimeout(() => {
      clearJustRegistered()
      setIntro(false)
    }, INTRO_MS)
    return () => clearTimeout(timer)
  }, [intro])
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
    <main className="relative isolate flex h-dvh flex-col px-4 pt-5 pb-4">
      {/* 登録した直後は、画面全体を薄い黄色から橙のグラデーションで覆う（登録画面の最後の背景と同じ） */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 -z-10 transition-opacity duration-(--duration-fade) ease-out motion-reduce:transition-none',
          intro ? 'opacity-100' : 'opacity-0',
        )}
        style={{ backgroundImage: 'linear-gradient(in srgb to bottom, var(--primary-soft) 5%, var(--primary) 100%)' }}
      />
      <header className="flex min-h-11 items-center justify-end">
        <Logo light={intro} />
      </header>
      <MapFrame className="mt-3 min-h-0 flex-1">
        <ViewingMap
          floor={floor}
          marks={marks.filter((m) => shownKinds.has(m.kind))}
          // 導入の間は開かず、通常の画面に切り替わるときに開く
          openId={intro ? null : openId}
          onFloorChange={setFloor}
          onOpenChange={setOpenId}
          className="h-full"
        />
        {/* 絞り込みのチップは地図の上端に重ねる。件数は、表示中の階のシールの数 */}
        <div
          inert={intro}
          className={cn(
            'absolute inset-x-3 top-3 flex gap-2 transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
            intro ? 'invisible opacity-0' : 'visible opacity-100',
          )}
        >
          {markKinds.map((kind) => (
            <BikkuriFilterButton
              key={kind}
              variant={kind}
              pressed={shownKinds.has(kind)}
              count={marks.filter((m) => m.floor === floor && m.kind === kind).length}
              onClick={() => toggleKind(kind)}
            />
          ))}
        </div>
        <DeliveredToast
          className={cn(
            'absolute bottom-3 left-1/2 -translate-x-1/2 transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
            intro ? 'visible opacity-100' : 'invisible opacity-0',
          )}
        />
      </MapFrame>
    </main>
  )
}
