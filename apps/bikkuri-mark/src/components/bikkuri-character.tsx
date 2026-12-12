import type { ReactNode } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { cn } from '@app/lib/utils'

// 「！」の形、顔、めくれた部分の色は、Figma の BikkuriSticker から取った
const BODY =
  'M26.0261 90.33C25.8748 90.5758 25.4588 90.8311 25.2603 90.8311C25.024 90.8311 24.5702 90.4246 24.5418 90.1693L23.4641 81.7745H3.89496C1.87187 81.7745 4.12502e-05 80.1673 4.12502e-05 78.0119V3.93274C-0.00941244 1.84347 1.60717 0.0189074 3.7248 0.0189074L31.9819 0C34.0239 0 35.8863 1.59767 35.8863 3.75312V78.182C35.8768 80.5077 33.5228 81.9824 31.3863 81.7366L26.0261 90.33Z'
const DOT =
  'M13.0843 0.00017824L26.1493 13.0841C26.1304 20.3162 20.2502 26.0829 13.1694 26.1302C6.08859 26.1775 0.0571343 20.354 0.000412186 13.1503C-0.05631 5.94656 5.74826 -0.0376365 13.0749 0.00017824H13.0843Z'
const SPIRAL =
  'M6.20058 8.69635C2.77834 8.69635 0.5 7.09868 0.5 4.40437C0.5 2.24893 2.72162 0.5 5.45374 0.5C7.64699 0.5 9.42429 1.89915 9.42429 3.61972C9.42429 4.99996 7.71317 6.03987 5.95478 6.03987C4.55563 6.03987 3.7048 5.21739 3.7048 4.12076'

const characters = {
  abunai: {
    fill: 'fill-kind-abunai',
    fold: '#FEB794',
    face: (
      <>
        <path transform="translate(0.467 23.617)" d="M10.8582 5.82348C9.25108 8.60286 5.68704 9.55768 2.90765 7.95056C0.128266 6.34343 -0.826557 2.77939 0.780571 0" fill="white" />
        <path transform="translate(24.571 23.617)" d="M10.0776 0C11.6848 2.77939 10.7299 6.34343 7.95056 7.95056C5.17117 9.55768 1.60713 8.60286 0 5.82348" fill="white" />
        <path
          transform="translate(14.436 30.835)"
          d="M0.500029 0.500029L0.78364 0.878175C1.38868 1.7101 2.62711 1.7101 3.23215 0.878175L3.51576 0.500029L3.79937 0.878175C4.40441 1.7101 5.64284 1.7101 6.24787 0.878175L6.53149 0.500029"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  tsukaenai: {
    fill: 'fill-kind-tsukaenai',
    fold: '#F5D867',
    face: (
      <>
        <g fill="white">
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
          strokeWidth={0.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  magirawashii: {
    fill: 'fill-kind-magirawashii',
    fold: '#B1C0CC',
    face: (
      <>
        <path transform="translate(0.541 23.377)" d={SPIRAL} stroke="white" strokeLinecap="round" />
        <path transform="translate(25.449 23.377)" d={SPIRAL} stroke="white" strokeLinecap="round" />
        <path
          transform="translate(15.202 26.894)"
          d="M2.75908 0.79411L4.45129 2.38233H1.07632L2.76853 0.79411H2.75908ZM2.75908 0C2.64564 0 2.52274 0.0472679 2.43765 0.132351L0.14986 2.27834C-0.162111 2.5714 0.04587 3.09136 0.471286 3.09136H5.03742C5.46284 3.09136 5.67082 2.5714 5.35885 2.27834L3.07105 0.132351C2.97651 0.0472679 2.86307 0 2.74963 0H2.75908Z"
          fill="white"
        />
      </>
    ),
  },
} as const satisfies Record<MarkKind, { fill: string; fold: string; face: ReactNode }>

/** 種類ごとの顔だけ。種類の色で塗った、地図のマーカーの四角に重ねる。飾りなので読み上げない */
export function BikkuriFace({ kind, className }: { kind: MarkKind; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-2 21 39.8957 17"
      fill="none"
      // マーカーでは半分ほどに縮むので、元の太さでは線がつぶれる
      className={cn('[&_[stroke]]:[stroke-width:1.6] [&_rect]:stroke-white [&_rect]:[stroke-width:0.8]', className)}
    >
      {characters[kind].face}
    </svg>
  )
}

/** 種類ごとに違う顔の「！」。種類のボタンに使う。飾りなので読み上げない */
export function BikkuriCharacter({ kind, className }: { kind: MarkKind; className?: string }) {
  const { fill, fold, face } = characters[kind]
  return (
    <svg aria-hidden="true" viewBox="0 0 35.8957 113" fill="none" className={cn('h-[100px] w-auto', className)}>
      <path d={BODY} className={fill} />
      <path transform="translate(4.867 86.874)" d={DOT} className={fill} />
      <path transform="translate(17.962 86.874)" d="M13.0556 13.065C5.84238 13.065 0 7.21317 0 0L13.0556 13.065Z" fill={fold} />
      {face}
    </svg>
  )
}
