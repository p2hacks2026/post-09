import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState, type MouseEvent } from 'react'
import type { MarkKind } from '@shared/entity/mark/mark'
import { ErrorScreen } from '@app/components/error-screen'
import { durationMs } from '@app/lib/duration'

/** エラーの種類ごとの文言と、「！」の顔（docs/spec/画面/エラーページ.md） */
const errorPages = {
  'mark-already-registered': {
    character: 'tsukaenai',
    title: 'このシールはもう登録済み！',
    description: ['書いたびっくりは、', '保存できていません'],
  },
  'invalid-mark-id': {
    character: 'magirawashii',
    title: 'このシールは使えないみたい！',
    description: ['シールの情報を', 'うまく読めません'],
  },
  'not-found': {
    character: 'magirawashii',
    title: 'ページが見つかりません！',
    description: ['URL が合っているか、', '見てみてください'],
  },
  unavailable: {
    character: 'tsukaenai',
    title: 'うまく読み込めません！',
    description: ['少し待って、', 'もう一度開いてみてください'],
  },
} as const satisfies Record<string, { character: MarkKind; title: string; description: readonly string[] }>

type ErrorKind = keyof typeof errorPages

const isErrorKind = (kind: string): kind is ErrorKind => Object.hasOwn(errorPages, kind)

/** `/errors/<種類>` のエラーページ。表にない種類は unavailable と同じ内容にする */
export function ErrorPage({ kind }: { kind: string }) {
  const { character, title, description } = errorPages[isErrorKind(kind) ? kind : 'unavailable']
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => void navigate({ to: '/' }), durationMs('move'))
    return () => clearTimeout(timer)
  }, [leaving, navigate])

  // 橙の面が下がりきってから移る。新しいタブで開く操作と、動きを減らす設定では、リンクの通常の動作に任せる
  const leave = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    e.preventDefault()
    setLeaving(true)
  }

  return (
    <ErrorScreen
      character={character}
      title={title}
      description={description}
      leaving={leaving}
      action={
        <Link to="/" onClick={leave}>
          トップページへ
        </Link>
      }
    />
  )
}
