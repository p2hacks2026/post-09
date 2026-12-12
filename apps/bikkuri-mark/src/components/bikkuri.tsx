import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'

// 形、顔、種類ごとのめくれた部分の色は、Figma の「ブラッシュアップ案 v7」の「登録 5」にある BikkuriSticker から取った。
// 座標は、棒の左上を原点とし、全体の高さを 113 とする
const HEIGHT = 113
const BAR = { width: 35.8957, height: 81.7745, radius: 3.9 }
const DOT_SIZE = 26.1303
const DOT_TOP = 86.874
const DOT =
  'M13.0843 0.00017824L26.1493 13.0841C26.1304 20.3162 20.2502 26.0829 13.1694 26.1302C6.08859 26.1775 0.0571343 20.354 0.000412186 13.1503C-0.05631 5.94656 5.74826 -0.0376365 13.0749 0.00017824H13.0843Z'
const TAIL = { left: 23.4641, width: 7.9222, height: 9.0566 }
const TAIL_SIDES =
  'M23.4641 81.7745L24.5418 90.1693C24.5702 90.4246 25.024 90.8311 25.2603 90.8311C25.4588 90.8311 25.8748 90.5758 26.0261 90.33L31.3863 81.7745'
const SPIRAL =
  'M6.20058 8.69635C2.77834 8.69635 0.5 7.09868 0.5 4.40437C0.5 2.24893 2.72162 0.5 5.45374 0.5C7.64699 0.5 9.42429 1.89915 9.42429 3.61972C9.42429 4.99996 7.71317 6.03987 5.95478 6.03987C4.55563 6.03987 3.7048 5.21739 3.7048 4.12076'

/** 全体の高さに対する、下端から丸の中心までの高さの割合。丸の中心で位置を指すときに使う */
export const DOT_CENTER_RATIO = 13.0652 / 113
/** 白い縁の太さ（px） */
export const EDGE = 2
/** 開いた吹き出しの幅（px、縁を含む） */
export const OPEN_WIDTH = 224

/** 座標の長さを、全体の高さ（フォントの大きさとして渡す）に比例する長さにする */
const u = (length: number) => `${length / HEIGHT}em`
/** 顔の線の太さ。小さく表示したときに線がつぶれないよう、1px より細くしない */
const line = (width: number) => `max(1px, ${u(width)})`

type Look = { solid: string; soft: string; fill: string; softFill: string; fold: string; face: ReactNode }

const looks = {
  abunai: {
    solid: 'bg-kind-abunai',
    soft: 'bg-kind-abunai-soft',
    fill: 'fill-kind-abunai',
    softFill: 'fill-kind-abunai-soft',
    fold: '#FEB794',
    face: (
      <>
        <path transform="translate(0.467 23.617)" d="M10.8582 5.82348C9.25108 8.60286 5.68704 9.55768 2.90765 7.95056C0.128266 6.34343 -0.826557 2.77939 0.780571 0" fill="white" />
        <path transform="translate(24.571 23.617)" d="M10.0776 0C11.6848 2.77939 10.7299 6.34343 7.95056 7.95056C5.17117 9.55768 1.60713 8.60286 0 5.82348" fill="white" />
        <path
          transform="translate(14.436 30.835)"
          d="M0.500029 0.500029L0.78364 0.878175C1.38868 1.7101 2.62711 1.7101 3.23215 0.878175L3.51576 0.500029L3.79937 0.878175C4.40441 1.7101 5.64284 1.7101 6.24787 0.878175L6.53149 0.500029"
          stroke="white"
          style={{ strokeWidth: line(1) }}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  tsukaenai: {
    solid: 'bg-kind-tsukaenai',
    soft: 'bg-kind-tsukaenai-soft',
    fill: 'fill-kind-tsukaenai',
    softFill: 'fill-kind-tsukaenai-soft',
    fold: '#F5D867',
    face: (
      <>
        {/* 地図の大きさでも目の線が見えるよう、小さいときだけ太らせる */}
        <g fill="white" stroke="white" style={{ strokeWidth: 'max(0px, 1.2px - 0.01em)' }}>
          <rect x={0.388} y={24.34} width={10.91} height={1.172} rx={0.47} />
          <rect x={2.75} y={24.928} width={0.879} height={6.693} rx={0.35} />
          <rect x={6.231} y={24.928} width={0.879} height={6.693} rx={0.35} />
          <rect x={24.599} y={24.34} width={10.91} height={1.172} rx={0.47} />
          <rect x={28.785} y={24.6} width={0.879} height={7.024} rx={0.35} />
          <rect x={32.267} y={24.6} width={0.879} height={7.015} rx={0.35} />
        </g>
        <path
          transform="translate(15.354 25.931)"
          d="M4.09976 1.11239C3.0504 0.129204 1.42436 0.129204 0.375001 1.11239"
          stroke="white"
          style={{ strokeWidth: line(0.75) }}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  magirawashii: {
    solid: 'bg-kind-magirawashii',
    soft: 'bg-kind-magirawashii-soft',
    fill: 'fill-kind-magirawashii',
    softFill: 'fill-kind-magirawashii-soft',
    fold: '#B1C0CC',
    face: (
      <>
        <path transform="translate(0.541 23.377)" d={SPIRAL} stroke="white" style={{ strokeWidth: line(1) }} strokeLinecap="round" />
        <path transform="translate(25.449 23.377)" d={SPIRAL} stroke="white" style={{ strokeWidth: line(1) }} strokeLinecap="round" />
        <path
          transform="translate(15.202 26.894)"
          d="M2.75908 0.79411L4.45129 2.38233H1.07632L2.76853 0.79411H2.75908ZM2.75908 0C2.64564 0 2.52274 0.0472679 2.43765 0.132351L0.14986 2.27834C-0.162111 2.5714 0.04587 3.09136 0.471286 3.09136H5.03742C5.46284 3.09136 5.67082 2.5714 5.35885 2.27834L3.07105 0.132351C2.97651 0.0472679 2.86307 0 2.74963 0H2.75908Z"
          fill="white"
        />
      </>
    ),
  },
} as const satisfies Record<MarkKind, Look>

/** 種類を選ぶ前の見た目 */
const unselected: Look = {
  solid: 'bg-primary',
  soft: 'bg-surface',
  fill: 'fill-primary',
  softFill: 'fill-surface',
  // Figma では白だが、白い背景の上で丸が欠けて見えるので、ほかの種類と同じく淡い色にする
  fold: '#FFDD8E',
  face: null,
}

type BikkuriProps = {
  /** びっくりの種類。色と顔を決める。種類を選ぶ前は null */
  kind: MarkKind | null
  /** 全体の高さ（CSS の長さ）。縁は含まない */
  size: string
  /** 地図などの上で見分けられるよう、白い縁と影を付ける */
  outlined?: boolean
  /** true にすると、棒を吹き出しに広げて children を表示する */
  open?: boolean
  /** 開いたときに吹き出しの中に表示するもの */
  children?: ReactNode
  className?: string
}

/** 吹き出しの形の棒と、めくれたシールの丸でできた「！」。飾りなので、読み上げの名前は使う側が付ける */
export function Bikkuri({ kind, size, outlined = false, open = false, children, className }: BikkuriProps) {
  const look: Look = kind ? looks[kind] : unselected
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

  const bar: CSSProperties = open
    ? { width: OPEN_WIDTH, height: `calc(${contentHeight}px + 2 * var(--edge))`, borderRadius: 'var(--radius-xl)' }
    : {
        width: `calc(${u(BAR.width)} + 2 * var(--edge))`,
        height: `calc(${u(BAR.height)} + 2 * var(--edge))`,
        borderRadius: `calc(${u(BAR.radius)} + var(--edge))`,
      }
  // 開くときはすぐ広げ、閉じるときは中身が消えてから縮める
  const barDelay = open ? 'delay-0' : 'delay-(--duration-fade)'

  return (
    <span
      className={cn('flex flex-col items-center', className)}
      style={{ fontSize: size, '--edge': outlined ? `${EDGE}px` : '0px' } as CSSProperties}
    >
      {/* 尻尾は棒の外に描くので、棒の overflow-hidden で切れないよう、棒と同じ大きさの入れ物に置く */}
      <span className="relative block">
        <span
          data-pin-body
          style={{ ...bar, borderWidth: 'var(--edge)' }}
          className={cn(
            'relative block overflow-hidden border-white',
            children !== undefined &&
              'transition-[width,height,background-color,border-radius] duration-(--duration-expand) ease-out motion-reduce:transition-none',
            barDelay,
            open ? look.soft : look.solid,
            outlined && (open ? 'shadow-overlay' : 'shadow-marker'),
          )}
        >
          {children !== undefined && (
            <span
              ref={contentRef}
              data-pin-content
              // 広げている間に文字が並び直さないよう、中身は開いた幅に固定する
              style={{ width: `calc(${OPEN_WIDTH}px - 2 * var(--edge))` }}
              className={cn(
                'block px-4 py-3 text-left text-body-s text-foreground wrap-anywhere',
                'transition-[opacity,visibility] duration-(--duration-fade) motion-reduce:transition-none',
                open ? 'visible opacity-100 delay-(--duration-expand)' : 'invisible opacity-0 delay-0',
              )}
            >
              {children}
            </span>
          )}
          {/* 顔は閉じた形にだけ出す。開くときはすぐ消し、閉じるときは棒が縮み終わってから出す。
              見えない間も吹き出しの文字に重なるので、タップと文字の選択を妨げないようにする */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${BAR.width} ${BAR.height}`}
            fill="none"
            style={{ width: u(BAR.width), height: u(BAR.height) }}
            className={cn(
              'pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 [&_*]:[vector-effect:non-scaling-stroke]',
              'transition-opacity duration-(--duration-fade) motion-reduce:transition-none',
              open ? 'opacity-0 delay-0' : 'opacity-100 delay-[calc(var(--duration-fade)+var(--duration-expand))]',
            )}
          >
            {look.face}
          </svg>
        </span>
        <svg
          aria-hidden="true"
          viewBox={`${TAIL.left} ${BAR.height} ${TAIL.width} ${TAIL.height}`}
          fill="none"
          style={{
            width: u(TAIL.width),
            height: u(TAIL.height),
            top: 'calc(100% - var(--edge))',
            left: `calc(50% + ${u(TAIL.left - BAR.width / 2)})`,
          }}
          className="absolute overflow-visible"
        >
          {/* 縁は、倍の太さの線を先に描き、内側の半分を塗りで隠す */}
          {outlined && <path d={TAIL_SIDES} stroke="white" strokeWidth={EDGE * 2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
          {/* 棒の下の縁と、縁の線の端を隠すため、塗りを棒の中まで延ばす */}
          <path
            d={`${TAIL_SIDES}V77H23.4641Z`}
            className={cn(
              'transition-[fill] duration-(--duration-expand) ease-out motion-reduce:transition-none',
              barDelay,
              open ? look.softFill : look.fill,
            )}
          />
        </svg>
      </span>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${DOT_SIZE} ${DOT_SIZE}`}
        fill="none"
        style={{ width: u(DOT_SIZE), height: u(DOT_SIZE), marginTop: `calc(${u(DOT_TOP - BAR.height)} - var(--edge))` }}
        className={cn('relative shrink-0 overflow-visible', outlined && 'drop-shadow-marker')}
      >
        {outlined && <path d={DOT} stroke="white" strokeWidth={EDGE * 2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
        <path d={DOT} className={look.fill} />
        <path transform="translate(13.095 0)" d="M13.0556 13.065C5.84238 13.065 0 7.21317 0 0L13.0556 13.065Z" fill={look.fold} />
      </svg>
    </span>
  )
}
