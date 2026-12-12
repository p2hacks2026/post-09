import { Link } from '@tanstack/react-router'
import type { MarkKind } from '@shared/entity/mark/mark'
import { ErrorScreen } from '@app/components/error-screen'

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
  return <ErrorScreen character={character} title={title} description={description} action={<Link to="/">トップページへ</Link>} />
}
