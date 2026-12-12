import { useState } from 'react'
import { ErrorScreen } from '@app/components/error-screen'
import { RegistrationScreen } from './registration-screen'

/** `/register/<ID>` の画面。開始画面を見せ、ボタンを押したら登録画面に切り替える */
export function Registration({ id }: { id: string }) {
  const [started, setStarted] = useState(false)
  if (started) return <RegistrationScreen id={id} />
  return (
    <ErrorScreen
      character="abunai"
      title="びっくりを登録しよう！"
      description={['シールを貼った場所と、', '気づいたことを教えてください']}
      action={
        <button type="button" onClick={() => setStarted(true)}>
          登録をはじめる
        </button>
      }
    />
  )
}
