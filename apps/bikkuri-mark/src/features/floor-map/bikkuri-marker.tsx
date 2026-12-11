import { useId } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { bikkuriKinds } from '@app/components/bikkuri-kinds'
import { bikkuriMarkFills } from '@app/components/bikkuri-kinds'
import { BikkuriMark } from '@app/components/bikkuri-shape'
import { cn } from '@app/lib/utils'
import { PinShape } from './floor-pin'

type BikkuriMarkerProps = {
  /** びっくりの種類。見た目は種類によらず同じで、読み上げの名前に使う */
  kind: MarkKind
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
    <span
      className={cn('relative block', className)}
      // 開いている間は、ボタンの代わりに開いた四角がタップを受けて閉じる。文字を選択した直後のタップでは閉じない
      onClick={() => {
        if (!open) return
        if (window.getSelection()?.isCollapsed === false) return
        onToggle()
      }}
    >
      <PinShape kind={kind} open={open}>
        {/* 開いた吹き出しの見出し。種類の名前は、ボタンの読み上げの名前にあるので、ここは読み上げない */}
        <span aria-hidden="true" className="mb-1 flex items-center gap-[5px] text-caption font-bold">
          <BikkuriMark className={bikkuriMarkFills[kind]} />
          {bikkuriKinds[kind]}
        </span>
        <span id={commentId} className="select-text">
          {comment}
        </span>
      </PinShape>
      {/*
        ボタンの中に置いた文字は読み上げの名前に吸収されるので、コメントはボタンの外に置き、ボタンを形の上に重ねる。
        開いている間はボタンがポインターの操作を受けないようにし、コメントを選択できるようにする。キーボードではボタンで閉じられる
      */}
      <button
        type="button"
        aria-label={`${bikkuriKinds[kind]}のびっくり`}
        aria-expanded={open}
        aria-controls={commentId}
        onClick={(e) => {
          // 外側の四角でも閉じる処理をするので、二重に切り替えないよう止める
          e.stopPropagation()
          onToggle()
        }}
        className={cn(
          'absolute inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          open && 'pointer-events-none',
        )}
      />
    </span>
  )
}
