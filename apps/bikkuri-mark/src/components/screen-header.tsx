import type { ReactNode } from 'react'
import { cn } from '@app/lib/utils'
import { Logo } from './logo'

type ScreenHeaderProps = {
  /** いまのモードの名前。画面の見出しになる */
  title: string
  /** 橙の背景の上に置くとき、文字とロゴを白にする */
  light?: boolean
  /** 左端に置くもの（BackButton） */
  children?: ReactNode
}

/** 画面の上端に置く、モードの名前とロゴ */
export function ScreenHeader({ title, light = false, children }: ScreenHeaderProps) {
  return (
    <header className="relative flex h-[58px] shrink-0 items-center pt-3">
      {children}
      <h1
        className={cn(
          'absolute left-1/2 -translate-x-1/2 text-title font-bold whitespace-nowrap',
          // グラデーションは補間できないので敷いたままにし、上に重なる文字の色を透明と白の間で動かす
          'bg-linear-to-b from-primary-strong from-33% to-primary-deep bg-clip-text transition-colors duration-(--duration-fade) motion-reduce:transition-none',
          light ? 'text-white' : 'text-transparent',
        )}
      >
        {title}
      </h1>
      <Logo light={light} className="ml-auto" />
    </header>
  )
}
