import type { ReactNode } from 'react'
import { cn } from '@app/lib/utils'

type MapFrameProps = {
  className?: string
  children: ReactNode
}

/** 地図を入れるカード。白い地に角を丸め、内側に影を落とす（Figma の地図のカード。縁と外側の影はない） */
export function MapFrame({ className, children }: MapFrameProps) {
  return (
    <div className={cn('relative overflow-hidden rounded-2xl bg-surface', className)}>
      {children}
      {/* 内側の影は、地図の上に重ねる。地図の操作は邪魔しない */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_2px_4px_4px_var(--shadow-warm)]" />
    </div>
  )
}
