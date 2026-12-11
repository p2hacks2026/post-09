import { useState, type ComponentProps } from 'react'
import { commentLength, MAX_COMMENT_LENGTH } from '@shared/entity/mark/comment'
import { cn } from '@app/lib/utils'

type TextareaProps = ComponentProps<'textarea'>

// 直前の操作がキーボードかどうか。テキストボックスは :focus-visible がマウスのフォーカスにも当てはまるので、
// フォーカスの輪をキーボードのときだけ出すには、操作の種類を自分で見分ける
let lastInputWasKeyboard = false
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => { if (e.key === 'Tab') lastInputWasKeyboard = true }, true)
  document.addEventListener('pointerdown', () => { lastInputWasKeyboard = false }, true)
}

/** 140 字ほどの文を入力する、「！」の吹き出しの形のテキストボックス。入力した字数を右下に表示する */
export function Textarea({ className, rows = 8, value, defaultValue, onChange, onFocus, onBlur, ...props }: TextareaProps) {
  // 非制御（defaultValue）でも字数を表示できるよう、入力した文字列を控えておく。制御のときは渡された値を使う
  const [typed, setTyped] = useState(String(defaultValue ?? ''))
  const text = value !== undefined ? String(value) : typed
  const [ring, setRing] = useState(false)
  return (
    <div className={cn('relative', className)}>
      <textarea
        // 幅 360px で全角 20 字ほどが 1 行に入るので、140 字は 7 行。禁則で行が増える分を 1 行足している
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          setTyped(e.target.value)
          onChange?.(e)
        }}
        onFocus={(e) => {
          setRing(lastInputWasKeyboard)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setRing(false)
          onBlur?.(e)
        }}
        className={cn(
          // 16px 未満にすると、iOS がフォーカスしたときに画面を拡大する
          'block w-full resize-none rounded-2xl border-4 border-primary bg-surface px-3.5 pt-3 pb-7 text-base leading-6 text-foreground',
          // 輪は、キーボードでフォーカスしたときだけ出す。吹き出しの外側に、背景から浮く白で描く
          'placeholder:text-muted-foreground outline-offset-2',
          ring ? 'outline-2 outline-surface' : 'outline-none',
          'disabled:opacity-50',
        )}
        {...props}
      />
      {/* 地図の「！」を指す吹き出しの尻尾。上の枠線の中央に、角を上にした四角を重ねる */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[5px] left-1/2 size-3.5 -translate-x-1/2 rotate-45 rounded-tl-[3px] border-t-4 border-l-4 border-primary bg-surface"
      />
      <span className="pointer-events-none absolute right-4 bottom-2 text-xs font-medium text-muted-foreground">
        {commentLength(text)} / {MAX_COMMENT_LENGTH}
      </span>
    </div>
  )
}
