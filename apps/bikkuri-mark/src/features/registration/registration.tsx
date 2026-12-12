import { useState, type ComponentProps } from 'react'
import { ErrorScreen } from '@app/components/error-screen'
import { RegistrationScreen } from './registration-screen'

type RegistrationProps = ComponentProps<typeof RegistrationScreen> & {
  /** true にすると、開始画面を出さずに登録画面から始める。Storybook で、途中の画面を直接表示するために使う */
  initialStarted?: boolean
}

/** `/register/<ID>` の画面。開始画面を見せ、ボタンを押したら登録画面に切り替える */
export function Registration({ initialStarted = false, ...props }: RegistrationProps) {
  const [started, setStarted] = useState(initialStarted)
  if (started) return <RegistrationScreen {...props} />
  return (
    <ErrorScreen
      character="plain"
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
