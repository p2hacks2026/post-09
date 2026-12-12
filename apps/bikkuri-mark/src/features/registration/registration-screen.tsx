import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { isValidComment } from '@shared/entity/mark/comment'
import { markKinds, type MarkKind } from '@shared/entity/mark/mark'
import { apiClient } from '@app/api/client'
import { BackButton } from '@app/components/back-button'
import { BikkuriButton } from '@app/components/bikkuri-button'
import { CharacterMessage } from '@app/components/character-message'
import { InlineMessage } from '@app/components/inline-message'
import { ScreenHeader } from '@app/components/screen-header'
import { Textarea } from '@app/components/textarea'
import type { FloorId } from '@app/features/floor-map/floors'
import { MapFrame } from '@app/features/floor-map/map-frame'
import { PlacementMap } from '@app/features/floor-map/placement-map'
import { markJustRegistered } from '@app/features/viewing/just-registered'
import { cn } from '@app/lib/utils'

/** 送信に失敗したときのメッセージ（docs/spec/画面/登録画面.md の「登録できない場合」） */
const failureMessages = {
  network: '送信失敗！電波を確かめて押してください',
  save: '保存失敗！少し時間をあけて押してください',
} as const

/** 「！」を置いてから、コメントの画面に移るまでの時間（ms）。置いた位置を見せてから移る */
const PLACE_DELAY = 600

/** 始めるボタンを押してから、エリアの画面に移るまでの時間（ms）。300ms で上がったあと、登録した直後のトーストの前と同じ 500ms の間をおく */
const LAUNCH_MS = 800
/** 始めるときに、背景の面と「！」が上がる高さ（px） */
const LAUNCH_RISE = 50

/** launch は、始めるボタンを押してからエリアの画面に移るまでの間。コメントを書く画面と、種類を選ぶ画面は、コメントを書き始めたかどうかで切り替わる */
type Step = 'start' | 'launch' | 'area' | 'pin' | 'comment'
type Screen = Step | 'type'

/** 開始のほかの、画面ごとの見出しと補足 */
const prompts = [
  { screen: 'area', heading: 'どの辺りですか？', lead: '大体の場所をタップすると、ズームします' },
  { screen: 'pin', heading: 'どの辺りですか？', lead: 'タッチでピンを指します' },
  { screen: 'comment', heading: 'どんなびっくり？', lead: '140字でつぶやいてください' },
  { screen: 'type', heading: 'どのタイプ？', lead: null },
] as const satisfies readonly { screen: Screen; heading: string; lead: string | null }[]

/**
 * 背景の橙の楕円の、上端の位置と幅（px）。ステップが進むと上がりながら広がる。値は Figma の Ellipse 1 から取った。
 * 下に見出しだけを見せる画面は下端から、ヘッダーを避ける画面は上端から、ほかは画面の高さに対する割合で位置を決める
 */
const ellipses = {
  start: { top: '50%', width: 1040 },
  launch: { top: `calc(50% - ${LAUNCH_RISE}px)`, width: 1040 },
  area: { top: 'calc(100% - 122px)', width: 510 },
  pin: { top: '53%', width: 1040 },
  comment: { top: '17%', width: 1624 },
  type: { top: '56px', width: 1798 },
  // 楕円の丸みで画面の角が白く残らないよう、上端より上まで上げる
  registered: { top: '-40px', width: 1798 },
} as const satisfies Record<Screen | 'registered', { top: string; width: number }>
/** 楕円が画面の下端より下に伸びている長さ（px） */
const ELLIPSE_OVERHANG = 142

type RegistrationScreenProps = {
  /** シールの ID。URL の `/register/<ID>` の `<ID>` */
  id: string
  /** 開始の画面を出さずに、エリアの画面から始める。Storybook で使う */
  started?: boolean
  /** 入力の途中から始めるときの値。Storybook で、途中の画面を直接表示するために使う */
  initial?: { area: [number, number]; placed?: [number, number]; comment?: string }
}

/**
 * シールを貼った場所とびっくりを登録する画面（docs/spec/画面/登録画面.md）。
 * 開始の画面のあと、エリア、ピン、コメントのステップごとに画面を切り替える
 */
export function RegistrationScreen({ id, started = false, initial }: RegistrationScreenProps) {
  const [step, setStep] = useState<Step>(!initial ? (started ? 'area' : 'start') : initial.placed ? 'comment' : 'pin')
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
  const [area, setArea] = useState<[number, number] | null>(initial?.area ?? null)
  const [placed, setPlaced] = useState<[number, number] | null>(initial?.placed ?? null)
  const [comment, setComment] = useState(initial?.comment ?? '')
  const screen: Screen = step === 'comment' && comment !== '' ? 'type' : step

  // 「！」を置き直すたびに待ち直す。待つ間に戻ったり階を変えたりしたら、移らない
  useEffect(() => {
    if (step !== 'pin' || !placed) return
    const timer = setTimeout(() => setStep('comment'), PLACE_DELAY)
    return () => clearTimeout(timer)
  }, [step, placed])

  useEffect(() => {
    if (step !== 'launch') return
    const timer = setTimeout(() => setStep('area'), LAUNCH_MS)
    return () => clearTimeout(timer)
  }, [step])

  // ステップは順に完了するので、前のステップが済んでいないときは後ろのステップを完了と数えない
  const completedSteps = !area ? 0 : !placed ? 1 : comment === '' ? 2 : 3

  const starting = step === 'start' || step === 'launch'
  // 開始の画面からエリアの画面に移ったときだけ、背景の面の動かし方を変える
  const [opening, setOpening] = useState(false)
  const canGoBack = !starting && step !== 'area'

  const reselectArea = () => {
    setArea(null)
    setPlaced(null)
    setStep('area')
  }

  const navigate = useNavigate()
  // 登録が済んだら、閲覧画面と同じ構図まで動かしてから移る。画面の切り替わりを、ひと続きの動きに見せる
  const [registeredKind, setRegisteredKind] = useState<MarkKind | null>(null)
  const registered = registeredKind !== null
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
    if (status === 201) {
      setRegisteredKind(kind)
    } else if (status === 409) {
      void navigate({ to: '/errors/$kind', params: { kind: 'mark-already-registered' }, replace: true })
    } else {
      setFailure('save')
      setSaving(false)
    }
  }

  return (
    // 画面の高さに収め、スクロールを出さない。地図が残りの高さを使う。高さはキーボードが開いても変えない
    <main
      inert={registered}
      className={cn('relative isolate flex flex-col px-4 transition-[padding] duration-(--duration-expand) ease-out motion-reduce:transition-none', registered ? 'pb-4' : 'pb-7')}
      style={{ height }}
    >
      <Backdrop screen={registered ? 'registered' : screen} opening={opening} />
      <ScreenHeader title="登録モード" light={registered} titleHidden={starting}>
        <BackButton onClick={reselectArea} inert={!canGoBack} className={cn('-ml-1.5', fade(canGoBack && !registered))} />
      </ScreenHeader>
      {/* 背景の面で示している進み具合は読み上げられないので、文で伝える */}
      <p role="status" className="sr-only">{!starting && `3 ステップ中 ${completedSteps} ステップ完了`}</p>
      {/* 画面を切り替えても拡大した表示を保つため、地図は同じ位置に置いたままにする */}
      <MapFrame inert={starting} className={cn('mt-4 min-h-0 flex-1', fade(!starting), opening && OPENING_DELAY)}>
        <PlacementMap
          floor={floor}
          area={area}
          placed={placed}
          registeredKind={registeredKind}
          onOverview={(snapshot) => {
            if (!placed || !registeredKind) return
            markJustRegistered({ id, floor, position: placed, kind: registeredKind, comment }, snapshot)
            // 登録画面に戻る操作で送り直せないように、どの遷移でも履歴を置き換える（docs/spec/index.md）
            void navigate({ to: '/', search: { mark: id }, replace: true })
          }}
          onFloorChange={setFloor}
          onAreaChange={(next) => {
            setArea(next)
            setOpening(false)
            setStep('pin')
          }}
          onPlace={setPlaced}
          // 拡大したあとに階を変える使い方はないので、階のスライダーはエリアの画面にだけ出す
          showFloorSlider={starting || screen === 'area' || registered}
          className="h-full"
        />
      </MapFrame>
      <Collapse open={step === 'comment' && !registered}>
        <div className="pt-4 pb-1">
          <Textarea
            aria-label="コメント"
            placeholder="どんなびっくりか、つぶやこう"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>
      </Collapse>
      <Collapse open={screen === 'type' && !registered}>
        <div ref={buttonsRef} className="flex flex-col">
          {/* 失敗を伝えたときにボタンがずれないよう、メッセージの場所も先に取っておく */}
          <InlineMessage message={failure && failureMessages[failure]} className="mt-1 mb-2.5" />
          <div className="grid grid-cols-3 gap-1.5 pb-3">
            {markKinds.map((kind) => (
              <BikkuriButton
                key={kind}
                variant={kind}
                className="w-full"
                disabled={saving || !isValidComment(comment)}
                onClick={() => void register(kind)}
              />
            ))}
          </div>
        </div>
      </Collapse>
      {/* 見出しは画面ごとに重ねて置き、いまの画面のものだけを見せる */}
      <div
        className={cn(
          'relative grid shrink-0 text-center font-bold whitespace-nowrap text-white transition-[height,margin] duration-(--duration-expand) ease-out motion-reduce:transition-none',
          registered ? 'mt-0 h-0' : 'mt-3 h-14',
        )}
      >
        {prompts.map(({ screen: target, heading, lead }) => (
          <div key={target} className={cn('col-start-1 row-start-1', fade(screen === target && !registered))}>
            <p className="text-heading">{heading}</p>
            {lead && <p className="text-lead">{lead}</p>}
          </div>
        ))}
      </div>
      <StartMessage
        step={step}
        onStart={() => {
          setOpening(true)
          // 動きを減らす設定では、上がる動きがないので、間もおかない
          setStep(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'area' : 'launch')
        }}
      />
    </main>
  )
}

/** 面が下がる動きを隠さないよう、地図を出すのと「！」を消すのを、動きの後半まで遅らせる */
const OPENING_DELAY = 'delay-(--duration-fade)'

/** 開始の画面の「！」と文言。始めると、文言はその場で消え、「！」は背景の面と一緒に上がってから下がる */
function StartMessage({ step, onStart }: { step: Step; onStart: () => void }) {
  const open = step === 'start'
  const launching = step === 'launch'
  const gone = !open && !launching
  return (
    <div
      inert={!open}
      className={cn('absolute inset-0', open ? 'overflow-x-hidden overflow-y-auto' : 'pointer-events-none overflow-hidden')}
    >
      <CharacterMessage
        character="plain"
        characterClassName={cn(
          // 「！」が面に立ったまま動くよう、時間と緩急を Backdrop と揃える
          'transition-transform ease-out motion-reduce:transition-none',
          gone ? 'duration-(--duration-move)' : 'duration-(--duration-expand)',
          // LAUNCH_RISE と同じ高さ
          launching && '-translate-y-[50px]',
          // エリアの画面の面の上端（100% - 122px）と、開始の画面の面の上端（50%）の差
          gone && 'translate-y-[calc(50dvh-122px)]',
          '*:transition-[opacity,visibility] *:duration-(--duration-fade) *:motion-reduce:transition-none',
          gone && '*:invisible *:opacity-0 *:delay-(--duration-fade)',
        )}
        bodyClassName={fade(open)}
        title="びっくりを登録しよう！"
        description={['シールを貼った場所と、', '気づいたことを教えてください']}
        action={
          <button type="button" onClick={onStart}>
            登録をはじめる
          </button>
        }
      />
    </div>
  )
}

/** 背景。白い地に、橙の楕円が下から上がってくる */
function Backdrop({ screen, opening }: { screen: keyof typeof ellipses; opening: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className={cn(
          'absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-primary-deep transition-[top,width] ease-out motion-reduce:transition-none',
          opening && screen === 'area' ? 'duration-(--duration-move)' : 'duration-(--duration-expand)',
        )}
        style={{ ...ellipses[screen], bottom: -ELLIPSE_OVERHANG }}
      />
    </div>
  )
}

// 見えなくするときは visibility も変え、フェードが終わってから読み上げとフォーカスから外す
function fade(visible: boolean) {
  return cn(
    'transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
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
        'grid transition-[grid-template-rows,opacity,visibility] duration-(--duration-expand) ease-out motion-reduce:transition-none',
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
