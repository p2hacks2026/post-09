import type { ReactNode } from 'react'
import { cn } from '@app/lib/utils'

/** シールの丸の直径（px）。丸の中心がピンの座標になるよう、地図に置くときにこの半分だけ下にずらす */
export const STICKER_SIZE = 16

type PinShapeProps = {
  /** 渡すと、四角を上と左右に広げ、その中に表示する */
  children?: ReactNode
  className?: string
}

/**
 * 「！」の形。縦長の四角と、右下の吹き出しの尻尾と、下のシールの丸を描く（#14 の画像）。
 * 中身を渡すと四角がテキストボックスに広がる。尻尾とシールの丸の位置は広げても変わらない
 */
export function PinShape({ children, className }: PinShapeProps) {
  const open = children !== undefined
  return (
    <span className={cn('flex flex-col items-center', className)}>
      <span
        className={cn(
          'relative block rounded-sm border-2 border-foreground bg-background',
          open ? 'w-56 p-3 text-left text-sm leading-5 text-foreground wrap-anywhere' : 'h-[42px] w-5',
        )}
      >
        {children}
        {/* 閉じた四角の右端に合わせる。四角の中心から 2px 右に左端を置くと、幅 8px で右端が閉じた四角の右端と重なる */}
        <svg
          aria-hidden="true"
          viewBox="0 0 8 9"
          className="absolute left-[calc(50%+2px)] h-[9px] w-2 overflow-visible"
          // 四角の下の線に重ね、尻尾の付け根の線を背景で隠す
          style={{ top: 'calc(100% - 1px)' }}
        >
          <path d="M0 0 H7 V8 Z" className="fill-background" />
          <path d="M0 0 L7 8 V-1" fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-foreground" />
        </svg>
      </span>
      <Sticker />
    </span>
  )
}

/** 右上がめくれたシールの丸 */
function Sticker() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width={STICKER_SIZE} height={STICKER_SIZE} className="mt-2 overflow-visible">
      {/* めくれた部分は、丸の右上を切り取り、外へ反った紙の裏を黒く塗って描く */}
      <path d="M7.4 1.5 A6.5 6.5 0 1 0 14.5 8.6 L15.6 0.4 Z" strokeWidth={2} strokeLinejoin="round" className="fill-background stroke-foreground" />
      <path d="M7.4 1.5 L15.6 0.4 L14.5 8.6 Q11.4 4.6 7.4 1.5 Z" strokeWidth={1} strokeLinejoin="round" className="fill-foreground stroke-foreground" />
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
