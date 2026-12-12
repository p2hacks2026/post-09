import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { BikkuriFace } from '@app/components/bikkuri-character'
import { BikkuriShape } from '@app/components/bikkuri-shape'
import { cn } from '@app/lib/utils'

/** シールの丸の直径（px）。丸の中心がピンの座標になるよう、地図に置くときにこの半分だけ下にずらす */
export const STICKER_SIZE = 18

/** 閉じた四角の大きさ（px、枠線を含む） */
const CLOSED = { width: 26, height: 54 }
/** 閉じた四角の上の辺（枠線の内側）から顔までの高さ（px） */
const FACE_TOP = 13
/** 四角とシールの丸のあいだ（px） */
const STICKER_GAP = 5
/** 閉じた形が、シールの丸の中心（ピンの座標）から上に伸びる高さ（px） */
export const CLOSED_PIN_HEIGHT = CLOSED.height + STICKER_GAP + STICKER_SIZE / 2
/** 開いた四角の幅（px、枠線を含む） */
export const OPEN_WIDTH = 224
export const BORDER = 2

/** 種類ごとの、閉じた四角と丸の色、開いた四角の地の色、尻尾の塗り */
const tones = {
  abunai: { solid: 'bg-kind-abunai', soft: 'bg-kind-abunai-soft', fill: 'fill-kind-abunai', softFill: 'fill-kind-abunai-soft' },
  tsukaenai: { solid: 'bg-kind-tsukaenai', soft: 'bg-kind-tsukaenai-soft', fill: 'fill-kind-tsukaenai', softFill: 'fill-kind-tsukaenai-soft' },
  magirawashii: { solid: 'bg-kind-magirawashii', soft: 'bg-kind-magirawashii-soft', fill: 'fill-kind-magirawashii', softFill: 'fill-kind-magirawashii-soft' },
} as const satisfies Record<MarkKind, { solid: string; soft: string; fill: string; softFill: string }>

type PinShapeProps = {
  /** びっくりの種類。色と顔を決める */
  kind: MarkKind
  /** true にすると、四角を上と左右に広げ、中身を表示する */
  open?: boolean
  /** 開いたときに四角の中に表示するもの */
  children?: ReactNode
  className?: string
}

/**
 * 「！」の形。縦長の四角と、下の辺の右寄りから出る吹き出しの尻尾と、下のシールの丸を描く（#14 の画像）。
 * 開くと四角がテキストボックスに広がる。尻尾とシールの丸の位置は広げても変わらない。
 * 動きの長さは、登録画面の欄が開く動き（300ms）とフェード（200ms）にそろえている
 */
export function PinShape({ kind, open = false, children, className }: PinShapeProps) {
  const tone = tones[kind]
  const contentRef = useRef<HTMLSpanElement>(null)
  const [contentHeight, setContentHeight] = useState(0)

  // 広げたあとの高さを決めるため、中身を開いた幅で並べて高さを測る。中身は閉じている間も置いておき、見えなくするだけにする。
  // 地図のマーカーはページに入る前に描かれ、そのときに測ると 0 になるので、大きさが変わるたびに測り直す
  useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) return
    setContentHeight(content.offsetHeight)
    const observer = new ResizeObserver(() => setContentHeight(content.offsetHeight))
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  const size = open ? { width: OPEN_WIDTH, height: contentHeight + BORDER * 2 } : CLOSED

  return (
    <span className={cn('flex flex-col items-center', className)}>
      {/* 尻尾は四角の外に描くので、四角の overflow-hidden で切れないよう、四角と同じ大きさの入れ物に置く */}
      <span className="relative block">
        <span
          data-pin-body
          style={size}
          className={cn(
            'relative block overflow-hidden border-2 border-white',
            'transition-[width,height,background-color,border-radius] duration-(--duration-expand) ease-out motion-reduce:transition-none',
            // 閉じた形は種類の色の四角、開くと種類の淡い色の吹き出しになる
            open
              ? cn(tone.soft, 'rounded-xl shadow-overlay')
              : cn(tone.solid, 'rounded-sm shadow-marker'),
            // 開くときはすぐ広げ、閉じるときは中身が消えてから縮める
            open ? 'delay-0' : 'delay-(--duration-fade)',
          )}
        >
          <span
            ref={contentRef}
            data-pin-content
            // 広げている間に文字が並び直さないよう、中身は開いた幅に固定する
            style={{ width: OPEN_WIDTH - BORDER * 2 }}
            className={cn(
              'block px-4 py-3 text-left text-body-s text-foreground wrap-anywhere',
              'transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
              open ? 'visible opacity-100 delay-(--duration-expand)' : 'invisible opacity-0 delay-0',
            )}
          >
            {children}
          </span>
          {/* 顔は閉じた形にだけ出す。開くときはすぐ消し、閉じるときは四角が縮み終わってから出す */}
          <span
            style={{ width: CLOSED.width - BORDER * 2, top: FACE_TOP }}
            className={cn(
              'absolute left-1/2 -translate-x-1/2 transition-opacity duration-(--duration-fade) motion-reduce:transition-none',
              open ? 'opacity-0 delay-0' : 'opacity-100 delay-[calc(var(--duration-fade)+var(--duration-expand))]',
            )}
          >
            <BikkuriFace kind={kind} className="block w-full" />
          </span>
        </span>
        {/*
          尻尾は左の辺が垂直で、右の辺が斜めに下の辺へ戻る三角。左の辺は四角の中心から 6.5px 右（閉じた四角の幅の 75%）に置き、
          斜めの辺は角の丸みが始まる手前（約 86%）で下の辺に戻す。
          下の枠線に重ねて置き、枠線の太さの分を背景で塗り、尻尾の付け根の枠線を隠す。
          枠線を小数の太さにすると、ブラウザが整数に丸めて尻尾の線と食い違うので、どちらも 1px にする
        */}
        <svg
          aria-hidden="true"
          viewBox="0 0 4 6"
          className="absolute top-[calc(100%-1px)] left-[calc(50%+6px)] h-[6px] w-[4px] overflow-visible"
        >
          <path d="M0.5 0 V5 L3.3 0.5 V0 Z" className={open ? tone.softFill : tone.fill} />
          {/* 付け根の両側で下の枠線と重なるよう、枠線の上を左右に延ばして 1 本の折れ線にする。線の端が枠線から飛び出さない */}
          <path d="M-0.5 0.5 H0.5 V5 L3.3 0.5 H3.5" fill="none" strokeWidth={1} strokeLinejoin="miter" className="stroke-white" />
        </svg>
      </span>
      <Sticker fill={tone.fill} />
    </span>
  )
}

/** 右上がめくれたシールの丸 */
function Sticker({ fill }: { fill: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width={STICKER_SIZE} height={STICKER_SIZE} style={{ marginTop: STICKER_GAP }} className="overflow-visible">
      {/* 丸いシールの右上を、まっすぐな折り目で手前に折り返した形。折り返した部分は、切り取った円の一部を折り目について裏返したものなので、同じ半径の円弧で描く */}
      <path d="M7.75 0.8 A7.2 7.2 0 1 0 15.2 8 Z" strokeWidth={1.5} strokeLinejoin="round" className={cn('stroke-white', fill)} />
      <path d="M7.75 0.8 L15.2 8 A7.2 7.2 0 0 1 7.75 0.8 Z" strokeWidth={1.5} strokeLinejoin="round" className="fill-white stroke-white" />
    </svg>
  )
}

type FloorPinProps = {
  /** 読み上げの名前 */
  label: string
  className?: string
}

/** 地図に置く「！」のピン。下の丸の中心が場所を指す（種類を選ぶ前なので、橙の「！」） */
export function FloorPin({ label, className }: FloorPinProps) {
  return (
    <span role="img" aria-label={label} className={cn('block', className)}>
      <BikkuriShape />
    </span>
  )
}
