import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { isValidComment } from '@shared/entity/mark/comment'
import { markKinds, type MarkKind } from '@shared/entity/mark/mark'
import { apiClient } from '@app/api/client'
import { BackButton } from '@app/components/back-button'
import { BikkuriButton } from '@app/components/bikkuri-button'
import { InlineMessage } from '@app/components/inline-message'
import { StepIndicator } from '@app/components/step-indicator'
import { Textarea } from '@app/components/textarea'
import type { FloorId } from '@app/features/floor-map/floors'
import { PlacementMap } from '@app/features/floor-map/placement-map'
import { cn } from '@app/lib/utils'

const steps = ['エリア', 'ピン', 'コメント'] as const

/** 送信に失敗したときのメッセージ（docs/spec/画面/登録画面.md の「登録できない場合」） */
const failureMessages = {
  network: '登録できませんでした。ネットワークにつながっているかを確かめて、もう一度ボタンを押してください。',
  save: '登録できませんでした。時間をおいて、もう一度ボタンを押してください。',
} as const

/** 「！」を置いてから、コメントの画面に移るまでの時間（ms）。置いた位置を見せてから移る */
const PLACE_DELAY = 800

type Screen = 'area' | 'pin' | 'comment'

type RegistrationScreenProps = {
  /** シールの ID。URL の `/register/<ID>` の `<ID>` */
  id: string
}

/**
 * シールを貼った場所とびっくりを登録する画面（docs/spec/画面/登録画面.md）。
 * エリア、ピン、コメントのステップごとに画面を切り替える
 */
export function RegistrationScreen({ id }: RegistrationScreenProps) {
  const [screen, setScreen] = useState<Screen>('area')
  const height = useKeyboardSafeHeight()
  const buttonsRef = useRef<HTMLDivElement>(null)

  // キーボードが開いて表示領域が縮んだら、びっくりボタンまで見えるように画面全体を押し上げる
  useEffect(() => {
    const scroll = () => {
      if (!(document.activeElement instanceof HTMLTextAreaElement)) return
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      buttonsRef.current?.scrollIntoView({ block: 'end', behavior: reduceMotion ? 'auto' : 'smooth' })
    }
    window.addEventListener('resize', scroll)
    return () => window.removeEventListener('resize', scroll)
  }, [])
  const [floor, setFloor] = useState<FloorId>('1')
  const [area, setArea] = useState<[number, number] | null>(null)
  const [placed, setPlaced] = useState<[number, number] | null>(null)
  const [comment, setComment] = useState('')

  // 「！」を置き直すたびに待ち直す。待つ間に戻ったり階を変えたりしたら、移らない
  useEffect(() => {
    if (screen !== 'pin' || !placed) return
    const timer = setTimeout(() => setScreen('comment'), PLACE_DELAY)
    return () => clearTimeout(timer)
  }, [screen, placed])

  // ステップは順に完了するので、前のステップが済んでいないときは後ろのステップを完了と数えない
  const completed = !area ? null : !placed ? 'エリア' : comment === '' ? 'ピン' : 'コメント'

  const reselectArea = () => {
    setArea(null)
    setPlaced(null)
    setScreen('area')
  }

  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<keyof typeof failureMessages | null>(null)
  const register = async (kind: MarkKind) => {
    if (!placed) return
    setSaving(true)
    setFailure(null)
    let status: number
    try {
      ;({ status } = await apiClient.api.v1.marks.$post({ json: { id, floor, position: placed, kind, comment } }))
    } catch {
      setFailure('network')
      setSaving(false)
      return
    }
    // 登録画面に戻る操作で送り直せないように、どの遷移でも履歴を置き換える（docs/spec/index.md）
    if (status === 201) {
      void navigate({ to: '/', search: { mark: id }, replace: true })
    } else if (status === 409) {
      void navigate({ to: '/errors/$kind', params: { kind: 'mark-already-registered' }, replace: true })
    } else {
      setFailure('save')
      setSaving(false)
    }
  }

  return (
    // 画面の高さに収め、スクロールを出さない。地図が残りの高さを使う。高さはキーボードが開いても変えない
    <main className="flex flex-col p-4" style={{ height }}>
      <header className="relative flex min-h-11 items-center justify-center">
        <BackButton onClick={reselectArea} inert={screen === 'area'} className={cn('absolute left-0', fade(screen !== 'area'))} />
        <StepIndicator steps={steps} completed={completed} />
      </header>
      <Collapse open={screen !== 'comment'}>
        <div className="grid pt-4 text-center text-lg">
          <p className={cn('col-start-1 row-start-1', fade(screen === 'area'))}>どの辺ですか？</p>
          <p className={cn('col-start-1 row-start-1', fade(screen === 'pin'))}>ピンを指してください</p>
        </div>
      </Collapse>
      {/* 画面を切り替えても拡大した表示を保つため、地図は同じ位置に置いたままにする */}
      <PlacementMap
        floor={floor}
        area={area}
        placed={placed}
        onFloorChange={setFloor}
        onAreaChange={(next) => {
          setArea(next)
          setScreen('pin')
        }}
        onPlace={setPlaced}
        // 拡大したあとに階を変える使い方はないので、階のスライダーはエリアの画面にだけ出す
        showFloorSlider={screen === 'area'}
        className="mt-4 h-auto min-h-0 flex-1"
      />
      <Collapse open={screen === 'comment'}>
        <div className="flex flex-col gap-4 pt-4 pb-1">
          <Textarea
            aria-label="コメント"
            placeholder="詳細を教えてください"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          {/* 失敗を伝えたときにボタンがずれないよう、メッセージの場所も先に取っておく */}
          <InlineMessage message={failure && failureMessages[failure]} />
          {/* 入力を始めたときに地図が縮まないよう、ボタンの場所は先に取っておき、入力するまで見えなくする */}
          <div ref={buttonsRef} className={cn('flex justify-center gap-4', fade(comment !== ''))}>
            {markKinds.map((kind) => (
              <BikkuriButton
                key={kind}
                variant={kind}
                disabled={saving || !isValidComment(comment)}
                onClick={() => void register(kind)}
              />
            ))}
          </div>
        </div>
      </Collapse>
    </main>
  )
}

// 見えなくするときは visibility も変え、フェードが終わってから読み上げとフォーカスから外す
function fade(visible: boolean) {
  return cn(
    'transition-[opacity,visibility] duration-200 motion-reduce:transition-none',
    visible ? 'visible opacity-100' : 'invisible opacity-0',
  )
}

/**
 * 開くと中身の高さまで広がり、閉じると高さ 0 に縮む。縮んだ分は地図が使うので、地図の大きさも滑らかに変わる。
 * grid の行を 0fr と 1fr の間で動かすと、中身の高さを測らずに高さを補間できる
 */
function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div
      inert={!open}
      className={cn(
        'grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out motion-reduce:transition-none',
        open ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0',
      )}
    >
      {/* 中身のフォーカスリングが切れないよう、切り取る範囲を左右に 4px 広げる。中身の位置は変えない */}
      <div className="-mx-1 min-h-0 overflow-hidden px-1">{children}</div>
    </div>
  )
}

/**
 * 画面の高さ（px）。キーボードを開くとレイアウトごと縮めるブラウザ（Android の Firefox など）でも、
 * 入力中は高さを変えず、地図を縮めない。入力していないときの変化（画面の回転など）には合わせる
 */
function useKeyboardSafeHeight() {
  const [height, setHeight] = useState(() => window.innerHeight)
  useEffect(() => {
    const update = () => {
      if (!(document.activeElement instanceof HTMLTextAreaElement)) setHeight(window.innerHeight)
    }
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return height
}
