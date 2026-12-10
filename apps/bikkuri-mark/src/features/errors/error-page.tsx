import { Link } from '@tanstack/react-router'
import { ErrorScreen } from '@app/components/error-screen'

/** エラーの種類ごとの文言（docs/spec/画面/エラーページ.md） */
const errorPages = {
  'mark-already-registered': {
    title: 'このシールは登録済みです',
    description: '入力した内容は保存されていません。',
  },
  'invalid-mark-id': {
    title: 'このシールは使えません',
    description: 'シールに書き込まれた情報が正しくないため、登録できません。',
  },
  unavailable: {
    title: '読み込めませんでした',
    description: '時間をおいて、もう一度開いてください。',
  },
} as const

type ErrorKind = keyof typeof errorPages

const isErrorKind = (kind: string): kind is ErrorKind => Object.hasOwn(errorPages, kind)

/** `/errors/<種類>` のエラーページ。表にない種類は unavailable と同じ内容にする */
export function ErrorPage({ kind }: { kind: string }) {
  const { title, description } = errorPages[isErrorKind(kind) ? kind : 'unavailable']
  return <ErrorScreen title={title} description={description} action={<Link to="/">トップページへ</Link>} />
}
