import { Link } from '@tanstack/react-router'
import { ErrorScreen } from '@app/components/error-screen'

/** エラーの種類ごとの文言（docs/spec/画面/エラーページ.md） */
const errorPages = {
  'mark-already-registered': {
    title: 'このシール、もう登録ずみだった！',
    description: '書いてくれた内容は保存できなかったよ。ごめんね',
  },
  'invalid-mark-id': {
    title: 'あれ？このシールは使えないみたい',
    description: 'シールに書き込まれた情報がおかしくて、登録できないよ',
  },
  unavailable: {
    title: 'びっくり！読み込めなかった',
    description: 'ちょっと時間をおいて、また開いてみてね',
  },
} as const

type ErrorKind = keyof typeof errorPages

const isErrorKind = (kind: string): kind is ErrorKind => Object.hasOwn(errorPages, kind)

/** `/errors/<種類>` のエラーページ。表にない種類は unavailable と同じ内容にする */
export function ErrorPage({ kind }: { kind: string }) {
  const { title, description } = errorPages[isErrorKind(kind) ? kind : 'unavailable']
  return <ErrorScreen title={title} description={description} action={<Link to="/">トップページへ</Link>} />
}
