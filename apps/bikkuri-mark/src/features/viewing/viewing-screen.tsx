import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { markKinds, type MarkKind } from '@shared/entity/mark/mark'
import { apiClient } from '@app/api/client'
import { BikkuriFilterButton } from '@app/components/bikkuri-filter-button'
import { DeliveredToast } from '@app/components/delivered-toast'
import { ScreenHeader } from '@app/components/screen-header'
import type { FloorId } from '@app/features/floor-map/floors'
import { MapSnapshot } from '@app/features/floor-map/map-snapshot'
import { MapFrame } from '@app/features/floor-map/map-frame'
import { useFloorTransition } from '@app/features/floor-map/use-floor-transition'
import { ViewingMap, type ViewingMark } from '@app/features/floor-map/viewing-map'
import { cn } from '@app/lib/utils'
import { clearJustRegistered, justRegistered } from './just-registered'

/** 登録した直後に、導入（橙の背景とトースト）を見せる時間（ms） */
const INTRO_MS = 2500

type ViewingScreenProps = {
  /** 開いているびっくりのシールの ID。URL の `?mark=<ID>`。初期表示の階もこれで決める */
  mark: string | undefined
  /** 登録した直後の導入を見せる時間（ms）。Storybook で、導入を表示したままにするために使う */
  introMs?: number
}

/** 登録されたびっくりを地図で見る画面（docs/spec/画面/閲覧画面.md） */
export function ViewingScreen({ mark, introMs = INTRO_MS }: ViewingScreenProps) {
  // 登録した直後は、登録したびっくりを一覧の取得を待たずに出し、登録画面の地図から続けて見せる
  const [registered] = useState(() => justRegistered(mark))
  const [marks, setMarks] = useState<ViewingMark[]>(registered ? [registered.mark] : [])
  // 取得するまでは本部棟の 1 階を出し、取得したら mark のシールの階に切り替える
  const [floor, setFloor] = useState<FloorId>(registered?.mark.floor ?? '1')
  // 件数は、地図が切り替わるのに合わせて変える
  const { shownFloor } = useFloorTransition(floor)
  // 取得した一覧は、地図が初期表示の階に切り替わってから出す。すぐ出すと、切り替わるまで 1 階のマーカーが見える
  const [loadedMarks, setLoadedMarks] = useState<ViewingMark[] | null>(null)
  if (loadedMarks && shownFloor === floor) {
    setMarks(loadedMarks)
    setLoadedMarks(null)
  }
  const navigate = useNavigate()
  // 登録した直後だけ、橙の背景とトーストを見せてから、通常の画面に切り替える
  const [intro, setIntro] = useState(registered !== null)
  useEffect(() => {
    if (!intro) return
    const timer = setTimeout(() => {
      clearJustRegistered()
      setIntro(false)
    }, introMs)
    return () => clearTimeout(timer)
  }, [intro, introMs])
  useEffect(() => {
    let ignore = false
    const load = async () => {
      try {
        const res = await apiClient.api.v1.marks.$get()
        if (!res.ok) throw new Error(`GET /api/v1/marks: ${res.status}`)
        const { marks: loaded } = await res.json()
        if (ignore) return
        setLoadedMarks(loaded)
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
    <main className="relative isolate flex h-dvh flex-col px-4 pb-4">
      {/* 登録した直後は、画面全体を登録画面の背景と同じ橙で覆う */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 -z-10 bg-primary-deep transition-opacity duration-(--duration-fade) ease-out motion-reduce:transition-none',
          intro ? 'opacity-100' : 'opacity-0',
        )}
      />
      <ScreenHeader title={intro ? '登録モード' : '閲覧モード'} light={intro} />
      <MapFrame className="mt-4 min-h-0 flex-1">
        <ViewingMap
          floor={floor}
          marks={marks.filter((m) => shownKinds.has(m.kind))}
          // 導入の間は開かず、通常の画面に切り替わるときに開く
          openId={intro ? null : openId}
          highlightId={intro ? openId : null}
          onFloorChange={setFloor}
          onOpenChange={setOpenId}
          placeholder={registered?.snapshot ? <MapSnapshot {...registered.snapshot} /> : undefined}
          className="h-full"
        />
        {/* 絞り込みのチップは地図の上端に重ねる。件数は、表示中の階のシールの数 */}
        <div
          inert={intro}
          className={cn(
            'absolute inset-x-2 top-3 flex flex-wrap gap-2 transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
            intro ? 'invisible opacity-0' : 'visible opacity-100',
          )}
        >
          {markKinds.map((kind) => (
            <BikkuriFilterButton
              key={kind}
              variant={kind}
              pressed={shownKinds.has(kind)}
              count={marks.filter((m) => m.floor === shownFloor && m.kind === kind).length}
              onClick={() => toggleKind(kind)}
              // 地図の幅いっぱいに広げる。広い画面と、折り返して 1 つだけになった行で間延びしないよう、上限を付ける
              className="max-w-34 flex-auto"
            />
          ))}
        </div>
        <DeliveredToast
          className={cn(
            'absolute bottom-6 left-1/2 -translate-x-1/2 transition-[opacity,visibility,translate] motion-reduce:transition-none',
            // 登録画面から移る動きと続けて出すと、その一部に見えて見落とされる。画面が止まってから間をおいて、下から上げる
            'starting:translate-y-6 starting:opacity-0',
            intro ? 'visible opacity-100 delay-500 duration-(--duration-expand) ease-out' : 'invisible opacity-0 duration-(--duration-fade)',
          )}
        />
      </MapFrame>
    </main>
  )
}
