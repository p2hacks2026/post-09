import { useState, type ComponentProps } from 'react'
import { isValidComment } from '@shared/entity/mark/comment'
import { BackButton } from '@app/components/back-button'
import { BikkuriButton } from '@app/components/bikkuri-button'
import { StepIndicator } from '@app/components/step-indicator'
import { Textarea } from '@app/components/textarea'
import type { FloorId } from '@app/features/floor-map/floors'
import { PlacementMap } from '@app/features/floor-map/placement-map'

const steps = ['エリア', 'ピン', 'コメント'] as const
const kinds = ['abunai', 'kaiketsu'] as const satisfies readonly ComponentProps<typeof BikkuriButton>['variant'][]

type RegistrationScreenProps = {
  /** シールの ID。URL の `/register/<ID>` の `<ID>` */
  id: string
}

/** シールを貼った場所とびっくりを登録する画面（docs/spec/画面/登録画面.md）。保存の API はまだ呼ばない */
export function RegistrationScreen({ id }: RegistrationScreenProps) {
  const [floor, setFloor] = useState<FloorId>('1')
  const [area, setArea] = useState<[number, number] | null>(null)
  const [placed, setPlaced] = useState<[number, number] | null>(null)
  const [comment, setComment] = useState('')

  // ステップは順に完了するので、前のステップが済んでいないときは後ろのステップを完了と数えない
  const completed = !area ? null : !placed ? 'エリア' : comment === '' ? 'ピン' : 'コメント'

  const clearArea = () => {
    setArea(null)
    setPlaced(null)
  }

  const register = () => {
    // 戻る操作で登録画面に戻ると、登録済みのシールとしてまた遷移するので、履歴を置き換える（docs/spec/index.md）
    window.location.replace(`/?mark=${encodeURIComponent(id)}`)
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <header className="relative flex min-h-11 items-center justify-center">
        {area && <BackButton onClick={clearArea} className="absolute left-0" />}
        <StepIndicator steps={steps} completed={completed} />
      </header>
      {!placed && <p className="text-center text-lg">{area ? 'ピンを指してください' : 'どの辺ですか？'}</p>}
      <PlacementMap
        floor={floor}
        area={area}
        placed={placed}
        onFloorChange={(next) => {
          setFloor(next)
          clearArea()
        }}
        onAreaChange={setArea}
        onPlace={setPlaced}
      />
      <Textarea
        aria-label="コメント"
        placeholder="詳細を教えてください"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      {comment !== '' && (
        <div className="flex justify-center gap-4">
          {kinds.map((kind) => (
            <BikkuriButton key={kind} variant={kind} disabled={!isValidComment(comment)} onClick={register} />
          ))}
        </div>
      )}
    </main>
  )
}
