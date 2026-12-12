import { cn } from '@app/lib/utils'

/** 絞り込みのチップと、開いたマーカーの見出しで、種類の名前の横に置く「！」。色は `fill-*` のクラスで決める。飾りなので読み上げない */
export function BikkuriMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 22" className={cn('h-[22px] w-2.5 shrink-0 stroke-white', className)} strokeWidth={1.5}>
      <path d="M6.25 1.75H3.75C2.64543 1.75 1.75 2.64543 1.75 3.75V12.25C1.75 13.3546 2.64543 14.25 3.75 14.25H6.25C7.35457 14.25 8.25 13.3546 8.25 12.25V3.75C8.25 2.64543 7.35457 1.75 6.25 1.75Z" />
      <path d="M5 21.25C6.51878 21.25 7.75 20.0188 7.75 18.5C7.75 16.9812 6.51878 15.75 5 15.75C3.48122 15.75 2.25 16.9812 2.25 18.5C2.25 20.0188 3.48122 21.25 5 21.25Z" />
    </svg>
  )
}
