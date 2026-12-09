import { useEffect, useState, type ComponentProps } from 'react'
import { isValidComment } from '@shared/entity/mark/comment'
import { BackButton } from '@app/components/back-button'
import { BikkuriButton } from '@app/components/bikkuri-button'
import { StepIndicator } from '@app/components/step-indicator'
import { Textarea } from '@app/components/textarea'
import type { FloorId } from '@app/features/floor-map/floors'
import { PlacementMap } from '@app/features/floor-map/placement-map'
import { cn } from '@app/lib/utils'

const steps = ['エリア', 'ピン', 'コメント'] as const
const kinds = ['abunai', 'kaiketsu'] as const satisfies readonly ComponentProps<typeof BikkuriButton>['variant'][]

/** 「！」を置いてから、コメントの画面に移るまでの時間（ms）。置いた位置を見せてから移る */
const PLACE_DELAY = 800

type Screen = 'area' | 'pin' | 'comment'

type RegistrationScreenProps = {
  /** シールの ID。URL の `/register/<ID>` の `<ID>` */
  id: string
}

/**
 * シールを貼った場所とびっくりを登録する画面（docs/spec/画面/登録画面.md）。保存の API はまだ呼ばない。
 * エリア、ピン、コメントのステップごとに画面を切り替える
 */
export function RegistrationScreen({ id }: RegistrationScreenProps) {
  const [screen, setScreen] = useState<Screen>('area')
  const [floor, setFloor] = useState<FloorId>('1')
  const [area, setArea] = useState<[number, number] | null>(null)
  const [placed, setPlaced] = useState<[number, number] | null>(null)
  const [comment, setComment] = useState('')

  // 「！」を置き直すたびに待ち直す。待つ間に戻ったり階を変えたりしたら、移らない
  useEffect(() => {
    if (screen !== 'pin' || !placed) return
    const timer = setTimeout(() => setScreen('comment'), PLACE_DELAY)
    return () => clearTimeout(timer)
  }, [screen, placed])

  // ステップは順に完了するので、前のステップが済んでいないときは後ろのステップを完了と数えない
  const completed = !area ? null : !placed ? 'エリア' : comment === '' ? 'ピン' : 'コメント'

  const reselectArea = () => {
    setArea(null)
    setPlaced(null)
    setScreen('area')
  }

  const register = () => {
    // 戻る操作で登録画面に戻ると、登録済みのシールとしてまた遷移するので、履歴を置き換える（docs/spec/index.md）
    window.location.replace(`/?mark=${encodeURIComponent(id)}`)
  }

  return (
    // 画面の高さに収め、スクロールを出さない。地図が残りの高さを使う
    <main className="mx-auto flex h-dvh max-w-md flex-col gap-4 p-4">
      <header className="relative flex min-h-11 items-center justify-center">
        {screen !== 'area' && <BackButton onClick={reselectArea} className="absolute left-0" />}
        <StepIndicator steps={steps} completed={completed} />
      </header>
      {screen === 'area' && <p className="text-center text-lg">どの辺ですか？</p>}
      {screen === 'pin' && <p className="text-center text-lg">ピンを指してください</p>}
      {/* 画面を切り替えても拡大した表示を保つため、地図は同じ位置に置いたままにする */}
      <PlacementMap
        floor={floor}
        area={area}
        placed={placed}
        onFloorChange={setFloor}
        onAreaChange={(next) => {
          setArea(next)
          setScreen('pin')
        }}
        onPlace={setPlaced}
        // 拡大したあとに階を変える使い方はないので、階のスライダーはエリアの画面にだけ出す
        showFloorSlider={screen === 'area'}
        className="h-auto min-h-0 flex-1"
      />
      {screen === 'comment' && (
        <>
          <Textarea
            aria-label="コメント"
            placeholder="詳細を教えてください"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          {/* 入力を始めたときに地図が縮まないよう、ボタンの場所は先に取っておき、入力するまで見えなくする */}
          <div className={cn('flex justify-center gap-4', comment === '' && 'invisible')}>
            {kinds.map((kind) => (
              <BikkuriButton key={kind} variant={kind} disabled={!isValidComment(comment)} onClick={register} />
            ))}
          </div>
        </>
      )}
    </main>
  )
}
