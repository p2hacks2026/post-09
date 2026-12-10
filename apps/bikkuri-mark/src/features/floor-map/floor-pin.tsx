import type { ReactNode } from 'react'
import { cn } from '@app/lib/utils'

/** シールの丸の直径（px）。丸の中心がピンの座標になるよう、地図に置くときにこの半分だけ下にずらす */
export const STICKER_SIZE = 14

type PinShapeProps = {
  /** 渡すと、四角を上と左右に広げ、その中に表示する */
  children?: ReactNode
  className?: string
}

/**
 * 「！」の形。縦長の四角と、下の辺の右寄りから出る吹き出しの尻尾と、下のシールの丸を描く（#14 の画像）。
 * 中身を渡すと四角がテキストボックスに広がる。尻尾とシールの丸の位置は広げても変わらない
 */
export function PinShape({ children, className }: PinShapeProps) {
  const open = children !== undefined
  return (
    <span className={cn('flex flex-col items-center', className)}>
      <span
        className={cn(
          'relative block rounded-[1.5px] border border-foreground bg-background',
          open ? 'w-56 p-3 text-left text-sm leading-5 text-foreground wrap-anywhere' : 'h-11 w-5',
        )}
      >
        {children}
        {/*
          尻尾は左の辺が垂直で、右の辺が斜めに下の辺へ戻る三角。左の辺は四角の中心から 5.5px 右（閉じた四角の幅の約 78%）に置き、
          斜めの辺は角の丸みが始まる手前（約 92%）で下の辺に戻す。
          top-full は下の枠線の上端なので、枠線の太さの分を背景で塗り、尻尾の付け根の枠線を隠す。
          枠線を小数の太さにすると、ブラウザが整数に丸めて尻尾の線と食い違うので、どちらも 1px にする
        */}
        <svg aria-hidden="true" viewBox="0 0 4 6" className="absolute top-full left-[calc(50%+5px)] h-[6px] w-[4px] overflow-visible">
          <path d="M0.5 0 V5 L3.3 0.5 V0 Z" className="fill-background" />
          {/* 付け根の両側で下の枠線と重なるよう、枠線の上を左右に延ばして 1 本の折れ線にする。線の端が枠線から飛び出さない */}
          <path d="M-0.5 0.5 H0.5 V5 L3.3 0.5 H3.5" fill="none" strokeWidth={1} strokeLinejoin="miter" className="stroke-foreground" />
        </svg>
      </span>
      <Sticker />
    </span>
  )
}

/** 右上がめくれたシールの丸 */
function Sticker() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width={STICKER_SIZE} height={STICKER_SIZE} className="mt-[5px] overflow-visible">
      {/* 丸いシールの右上を、まっすぐな折り目で手前に折り返した形。折り返した部分は、切り取った円の一部を折り目について裏返したものなので、同じ半径の円弧で描く */}
      <path d="M7.75 0.8 A7.2 7.2 0 1 0 15.2 8 Z" strokeWidth={1.2} strokeLinejoin="round" className="fill-background stroke-foreground" />
      <path d="M7.75 0.8 L15.2 8 A7.2 7.2 0 0 1 7.75 0.8 Z" className="fill-foreground" />
    </svg>
  )
}

type FloorPinProps = {
  /** 読み上げの名前 */
  label: string
  className?: string
}

/** 地図に置く「！」のピン。シールの丸の中心が場所を指す */
export function FloorPin({ label, className }: FloorPinProps) {
  return (
    <span role="img" aria-label={label} className={cn('block', className)}>
      <PinShape />
    </span>
  )
}
