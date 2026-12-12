import { useId } from 'react'
import { cn } from '@app/lib/utils'

type LogoProps = {
  /** 橙の背景の上に置くとき、白にする */
  light?: boolean
  className?: string
}

/** 「！」のマークと「MARK」の文字のロゴ */
export function Logo({ light = false, className }: LogoProps) {
  const gradientId = useId()
  const markId = useId()
  const fade = 'transition-[opacity,color] duration-(--duration-fade) motion-reduce:transition-none'
  return (
    <span role="img" aria-label="MARK" className={cn('inline-flex items-center', className)}>
      <svg aria-hidden="true" viewBox="0 0 29 29" className="size-7" fill="none">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="var(--primary-strong)" />
            <stop offset="1" stopColor="var(--primary-deep)" />
          </linearGradient>
          <g id={markId}>
            <path d="M16.0698 20.987C16.0408 21.0341 15.961 21.0831 15.9229 21.0831C15.8776 21.0831 15.7906 21.0051 15.7852 20.9562L15.5786 19.3467H11.8249C11.437 19.3467 11.0781 19.0386 11.0781 18.6253V4.42256C11.0781 4.022 11.3863 3.67219 11.7941 3.67037L17.2116 3.66675C17.6031 3.66675 17.9602 3.97306 17.9602 4.38631V18.6561C17.9584 19.102 17.5071 19.3847 17.0974 19.3376L16.0698 20.9852V20.987Z" />
            <path d="M14.5183 20.3218L17.0232 22.8303C17.0196 24.2169 15.8922 25.3225 14.5347 25.3316C13.1771 25.3406 12.0207 24.2241 12.0098 22.843C11.999 21.4619 13.1118 20.3146 14.5165 20.3218H14.5183ZM16.929 22.8231L14.5582 20.4541C14.6072 21.7464 15.6367 22.7777 16.929 22.8231Z" />
            <path d="M16.9293 22.823C15.637 22.7777 14.6093 21.7446 14.5586 20.4541L16.9293 22.823Z" />
          </g>
        </defs>
        <g fill={`url(#${gradientId})`}>
          <use href={`#${markId}`} />
        </g>
        {/* グラデーションは補間できないので、白い形を重ねて不透明度を動かす */}
        <use href={`#${markId}`} fill="white" className={cn(fade, light ? 'opacity-100' : 'opacity-0')} />
      </svg>
      <span
        aria-hidden="true"
        className={cn(
          '-ml-1 bg-linear-to-b from-primary-strong from-33% to-primary-deep bg-clip-text text-logo font-bold',
          fade,
          light ? 'text-white' : 'text-transparent',
        )}
      >
        MARK
      </span>
    </span>
  )
}
