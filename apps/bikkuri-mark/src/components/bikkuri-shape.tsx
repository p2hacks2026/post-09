import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'

/** ピンの SVG の幅と高さ（px）。下の丸の中心は、下端から `BIKKURI_DOT_FROM_BOTTOM` だけ上にある */
export const BIKKURI_WIDTH = 28
export const BIKKURI_HEIGHT = 72
export const BIKKURI_DOT_FROM_BOTTOM = 14

const colors = {
  plain: 'var(--primary)',
  abunai: 'var(--kind-abunai)',
  kaiketsu: 'var(--kind-kaiketsu)',
} as const satisfies Record<MarkKind | 'plain', string>

type BikkuriShapeProps = {
  /** 色を決める。`plain` は種類を選ぶ前の橙 */
  kind: MarkKind | 'plain'
  /** true にすると、周りに白い縁を付けてシールの形にする（種類のボタン用） */
  sticker?: boolean
  className?: string
}

/**
 * 「！」の形。縦長の四角と、吹き出しの尻尾と、下のシールの丸を描く。飾りなので読み上げない。
 * 形は Figma の BikkuriMarker と BikkuriSticker から取った
 */
export function BikkuriShape({ kind, sticker = false, className }: BikkuriShapeProps) {
  const color = colors[kind]
  return (
    <svg
      aria-hidden="true"
      // シールは縁の分だけ上下左右に 4px 広げる
      viewBox={sticker ? '-4 -4 36 80' : '0 0 28 72'}
      className={cn('drop-shadow-[0_2px_2px_rgba(0,0,0,0.22)]', sticker ? 'h-20 w-9' : 'h-18 w-7', className)}
      fill="none"
    >
      {sticker && (
        <g fill="white" stroke="white" strokeWidth={10} strokeLinejoin="round">
          <path d="M20 2H8C5.79 2 4 3.79 4 6V42C4 44.21 5.79 46 8 46H20C22.21 46 24 44.21 24 42V6C24 3.79 22.21 2 20 2Z" />
          <path d="M15 44V52L20.5 44H15Z" />
          <circle cx={14} cy={58} r={7.75} />
        </g>
      )}
      <path
        d="M19.5 3H8.5C6.567 3 5 4.567 5 6.5V41.5C5 43.433 6.567 45 8.5 45H19.5C21.433 45 23 43.433 23 41.5V6.5C23 4.567 21.433 3 19.5 3Z"
        fill={color}
        stroke="white"
        strokeWidth={2}
      />
      <path d="M15 43.5V52L20.5 43.5H15Z" fill={color} />
      <path d="M15 45.5V52L20.5 45.5" stroke="white" strokeWidth={2} />
      <path
        d="M13.7508 50.7998C12.3384 50.8489 10.9718 51.3125 9.82107 52.1329C8.67038 52.9533 7.78655 54.0941 7.27974 55.4133C6.77292 56.7325 6.66552 58.1717 6.97093 59.5515C7.27633 60.9313 7.98104 62.1907 8.99722 63.1728C10.0134 64.1548 11.2961 64.8162 12.6855 65.0743C14.075 65.3325 15.5096 65.176 16.8108 64.6245C18.1119 64.073 19.2219 63.1507 20.0026 61.9727C20.7832 60.7947 21.1999 59.413 21.2008 57.9998L13.7508 50.7998Z"
        fill={color}
        stroke="white"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path
        d="M13.75 50.7998L21.2 57.9998C20.2337 58.0334 19.2705 57.872 18.3678 57.5252C17.4652 57.1784 16.6417 56.6534 15.9464 55.9814C15.2512 55.3095 14.6983 54.5044 14.321 53.6141C13.9436 52.7239 13.7494 51.7667 13.75 50.7998Z"
        fill="white"
        stroke="white"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  )
}
