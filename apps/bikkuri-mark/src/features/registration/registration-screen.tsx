import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { isValidComment } from '@shared/entity/mark/comment'
import { markKinds, type MarkKind } from '@shared/entity/mark/mark'
import { apiClient } from '@app/api/client'
import { BackButton } from '@app/components/back-button'
import { BikkuriButton } from '@app/components/bikkuri-button'
import { InlineMessage } from '@app/components/inline-message'
import { Logo } from '@app/components/logo'
import { StepIndicator } from '@app/components/step-indicator'
import { Textarea } from '@app/components/textarea'
import type { FloorId } from '@app/features/floor-map/floors'
import { MapFrame } from '@app/features/floor-map/map-frame'
import { PlacementMap } from '@app/features/floor-map/placement-map'
import { markJustRegistered } from '@app/features/viewing/just-registered'
import { cn } from '@app/lib/utils'

const steps = ['エリア', 'ピン', 'コメント'] as const

/** 送信に失敗したときのメッセージ（docs/spec/画面/登録画面.md の「登録できない場合」） */
const failureMessages = {
  network: '送れなかった…電波を確かめてもう一回！',
  save: '保存できなかった…少し待ってもう一回！',
} as const

/** 「！」を置いてから、コメントの画面に移るまでの時間（ms）。置いた位置を見せてから移る */
const PLACE_DELAY = 600

/** コメントを書く画面と、種類を選ぶ画面は、コメントを書き始めたかどうかで切り替わる */
type Step = 'area' | 'pin' | 'comment'
type Screen = Step | 'type'

/** 画面ごとの問いかけ。Figma のプロトタイプの文字の大きさ（px）に合わせる */
const prompts = [
  { screen: 'area', text: 'どの辺ですか？', className: 'text-heading' },
  { screen: 'pin', text: 'ピンを指してください', className: 'text-heading-s' },
  { screen: 'comment', text: 'どんなびっくり？', className: 'text-heading' },
  { screen: 'type', text: 'どのタイプ？', className: 'text-heading' },
] as const satisfies readonly { screen: Screen; text: string; className: string }[]

/**
 * 背景の橙の帯。ステップが進むと帯が上がる。種類を選ぶ画面では帯をやめ、画面全体の縦のグラデーションに切り替わる（`Backdrop`）。
 * 形（`path`、幅 530 の波形）と塗りは、Figma の登録 1〜5 の帯（Rectangle 1）の値そのもの。
 * 帯は画面の下端より 15px 下まで伸びている。塗りは、薄い黄色（`--primary-soft`）から橙（`--primary`）への縦のグラデーションで、
 * `from` は帯の上端での橙の割合（0〜1）
 */
const bands = {
  area: {
    height: 151,
    path: 'M530 20 L530 151 L0 151 L0 20 C0 20 79.9478 36 132.5 36 C185.052 36 344.948 0 397.5 0 C450.052 0 530 20 530 20 Z',
    from: 0.808,
  },
  pin: {
    height: 423.013,
    path: 'M530 66.4503 L530 423.013 L0 423.013 L0 66.4503 C0 66.4503 79.9478 0 132.5 0 C185.052 0 344.948 112.013 397.5 112.013 C450.052 112.013 530 66.4503 530 66.4503 Z',
    from: 0.483,
  },
  comment: {
    height: 675,
    path: 'M530 39.2332 L530 675 L0 675 L0 39.2332 C0 39.2332 79.9478 122.545 132.5 122.545 C185.052 122.545 344.948 0 397.5 0 C450.052 0 530 39.2332 530 39.2332 Z',
    from: 0.174,
  },
} as const satisfies Record<Exclude<Screen, 'type'>, { height: number; path: string; from: number }>
/** 帯が画面の下端より下に伸びている長さ（px） */
const BAND_OVERHANG = 15

type RegistrationScreenProps = {
  /** シールの ID。URL の `/register/<ID>` の `<ID>` */
  id: string
}

/**
 * シールを貼った場所とびっくりを登録する画面（docs/spec/画面/登録画面.md）。
 * エリア、ピン、コメントのステップごとに画面を切り替える
 */
export function RegistrationScreen({ id }: RegistrationScreenProps) {
  const [step, setStep] = useState<Step>('area')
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
  const screen: Screen = step === 'comment' && comment !== '' ? 'type' : step

  // 「！」を置き直すたびに待ち直す。待つ間に戻ったり階を変えたりしたら、移らない
  useEffect(() => {
    if (step !== 'pin' || !placed) return
    const timer = setTimeout(() => setStep('comment'), PLACE_DELAY)
    return () => clearTimeout(timer)
  }, [step, placed])

  // ステップは順に完了するので、前のステップが済んでいないときは後ろのステップを完了と数えない
  const completed = !area ? null : !placed ? 'エリア' : comment === '' ? 'ピン' : 'コメント'

  const reselectArea = () => {
    setArea(null)
    setPlaced(null)
    setStep('area')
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
      markJustRegistered(id)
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
    <main className="relative isolate flex flex-col px-4 pb-9" style={{ height }}>
      <Backdrop screen={screen} />
      <header className="relative flex min-h-11 items-center justify-between pt-5">
        {/* 帯が画面全体を覆うと、ヘッダーが橙の上に載るので、白にする */}
        <BackButton onClick={reselectArea} inert={step === 'area'} light={screen === 'type'} className={cn('-ml-1.5', fade(step !== 'area'))} />
        <Logo light={screen === 'type'} />
      </header>
      {/* 見た目では進み具合を問いかけで示すので、ステップの印は読み上げにだけ残す */}
      <StepIndicator steps={steps} completed={completed} className="sr-only" />
      {/* 画面を切り替えても拡大した表示を保つため、地図は同じ位置に置いたままにする */}
      <MapFrame className="mt-6 min-h-0 flex-1">
        <PlacementMap
          floor={floor}
          area={area}
          placed={placed}
          onFloorChange={setFloor}
          onAreaChange={(next) => {
            setArea(next)
            setStep('pin')
          }}
          onPlace={setPlaced}
          // 拡大したあとに階を変える使い方はないので、階のスライダーはエリアの画面にだけ出す
          showFloorSlider={screen === 'area'}
          className="h-full"
        />
      </MapFrame>
      <Collapse open={step === 'comment'}>
        <div className="pt-4 pb-1">
          <Textarea
            aria-label="コメント"
            placeholder="どんなびっくりか、つぶやこう"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>
      </Collapse>
      <Collapse open={screen === 'type'}>
        <div ref={buttonsRef} className="flex flex-col pt-4 pb-1">
          {/* 失敗を伝えたときにボタンがずれないよう、メッセージの場所も先に取っておく */}
          <InlineMessage message={failure && failureMessages[failure]} />
          <div className="flex justify-center gap-[11px] rounded-2xl bg-surface p-1">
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
      {/* 問いかけは画面ごとに重ねて置き、いまの画面のものだけを見せる */}
      <div className="relative mt-4 grid h-7 place-items-center text-center font-bold whitespace-nowrap text-white" style={{ lineHeight: '28px' }}>
        {prompts.map((prompt) => (
          <p key={prompt.screen} className={cn('col-start-1 row-start-1', prompt.className, fade(screen === prompt.screen))}>
            {prompt.text}
          </p>
        ))}
      </div>
    </main>
  )
}

// 帯の形で切り抜く。切り抜きの絵は、帯ごとに、幅 530px の帯の形をそのまま描く
function bandStyle(band: (typeof bands)[keyof typeof bands]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 530 ${band.height}"><path d="${band.path}"/></svg>`
  const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  const size = `530px ${band.height}px`
  const start = `color-mix(in srgb, var(--primary) ${band.from * 100}%, var(--primary-soft))`
  return {
    height: band.height,
    bottom: -BAND_OVERHANG,
    // Figma は sRGB で補間する。色に color-mix() を含むと、既定の補間が oklab になるので、色空間を指定する
    backgroundImage: `linear-gradient(in srgb to bottom, ${start}, var(--primary))`,
    maskImage: image,
    maskSize: size,
    maskPosition: 'center top',
    maskRepeat: 'no-repeat',
    WebkitMaskImage: image,
    WebkitMaskSize: size,
    WebkitMaskPosition: 'center top',
    WebkitMaskRepeat: 'no-repeat',
  }
}

/**
 * 背景。クリーム色の地に、橙の波形の帯が下から上がってくる。ステップが進むほど帯が高くなり、
 * 種類を選ぶ画面では、帯が消えて、画面全体を覆う縦のグラデーション（薄い黄色から橙）に切り替わる。
 * グラデーションは波を持たず、画面の高さによらず全面を覆う
 */
function Backdrop({ screen }: { screen: Screen }) {
  const full = screen === 'type'
  // 種類を選ぶ画面では、帯は消えるだけで動かさない。コメントの画面の位置から薄れていく
  const band = bands[full ? 'comment' : screen]
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className="absolute inset-x-0 transition-[height,bottom,opacity] ease-out motion-reduce:transition-none"
        // 高さと位置は展開、不透明度はフェードの時間で動かす（プロパティの並びと同じ順）
        style={{ ...bandStyle(band), opacity: full ? 0 : 1, transitionDuration: 'var(--duration-expand), var(--duration-expand), var(--duration-fade)' }}
      />
      <div
        className="absolute inset-0 transition-opacity duration-(--duration-fade) ease-out motion-reduce:transition-none"
        // 上の端は薄い黄色のまま、下の端で橙になる（Figma の登録 5 の塗り）
        style={{ backgroundImage: 'linear-gradient(in srgb to bottom, var(--primary-soft) 5%, var(--primary) 100%)', opacity: full ? 1 : 0 }}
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
