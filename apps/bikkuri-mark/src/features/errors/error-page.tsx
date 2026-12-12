import { Link } from '@tanstack/react-router'
import type { MarkKind } from '@shared/entity/mark/mark'
import { ErrorScreen } from '@app/components/error-screen'

/** エラーの種類ごとの文言と、「！」の顔（docs/spec/画面/エラーページ.md） */
const errorPages = {
  'mark-already-registered': {
    character: 'tsukaenai',
    title: 'このシールは登録済みです！',
    description: ['書いていただいた内容は、', '保存できませんでした'],
  },
  'invalid-mark-id': {
    character: 'magirawashii',
    title: 'このシールは使えません！',
    description: ['シールに書き込まれた情報が', '正しくないため、登録できません'],
  },
  'not-found': {
    character: 'magirawashii',
    title: 'ページが見つかりません！',
    description: ['URL が正しいか、', '確かめてください'],
  },
  unavailable: {
    character: 'tsukaenai',
    title: '読み込めませんでした！',
    description: ['時間をおいて、', 'もう一度開いてください'],
  },
} as const satisfies Record<string, { character: MarkKind; title: string; description: readonly string[] }>

type ErrorKind = keyof typeof errorPages

const isErrorKind = (kind: string): kind is ErrorKind => Object.hasOwn(errorPages, kind)

/** `/errors/<種類>` のエラーページ。表にない種類は unavailable と同じ内容にする */
export function ErrorPage({ kind }: { kind: string }) {
  const { character, title, description } = errorPages[isErrorKind(kind) ? kind : 'unavailable']
  return <ErrorScreen character={character} title={title} description={description} action={<Link to="/">トップページへ</Link>} />
}
