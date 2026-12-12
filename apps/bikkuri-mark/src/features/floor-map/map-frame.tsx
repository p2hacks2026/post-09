import type { ReactNode } from 'react'
import { cn } from '@app/lib/utils'

type MapFrameProps = {
  className?: string
  inert?: boolean
  children: ReactNode
}

/** 地図を入れるカード。白い地に橙の縁を付けて角を丸め、内側に影を落とす（Figma の地図のカード） */
export function MapFrame({ className, inert = false, children }: MapFrameProps) {
  return (
    <div inert={inert} className={cn('relative overflow-hidden rounded-2xl bg-surface', className)}>
      {children}
      {/* 内側の影は、地図の上に重ねる。地図の操作は邪魔しない */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-primary shadow-inset" />
    </div>
  )
}
