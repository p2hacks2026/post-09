import { useId } from 'react'
import { bikkuriKinds, type BikkuriKind } from '@app/components/bikkuri-kinds'
import { cn } from '@app/lib/utils'
import { PinShape } from './floor-pin'

type BikkuriMarkerProps = {
  /** びっくりの種類。見た目は種類によらず同じで、読み上げの名前に使う */
  kind: BikkuriKind
  /** びっくりのコメント */
  comment: string
  /** 開いているか */
  open: boolean
  /** タップしたときに呼ぶ。開くか閉じるかは使う側が決める */
  onToggle: () => void
  className?: string
}

/** 地図に置いた、登録されたびっくり（#14）。タップすると四角が広がってコメントを表示する */
export function BikkuriMarker({ kind, comment, open, onToggle, className }: BikkuriMarkerProps) {
  const commentId = useId()
  return (
    <span className={cn('relative block', className)}>
      <PinShape>{open ? <span id={commentId}>{comment}</span> : undefined}</PinShape>
      {/* ボタンの中に置いた文字は読み上げの名前に吸収されるので、コメントはボタンの外に置き、ボタンを形の上に重ねる */}
      <button
        type="button"
        aria-label={`${bikkuriKinds[kind]}のびっくり`}
        aria-expanded={open}
        aria-controls={open ? commentId : undefined}
        onClick={onToggle}
        className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    </span>
  )
}
