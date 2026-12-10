import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { markKinds } from '@shared/entity/mark/mark'
import { BackButton } from '@app/components/back-button'
import { BikkuriButton } from '@app/components/bikkuri-button'
import { StepIndicator } from '@app/components/step-indicator'
import { Textarea } from '@app/components/textarea'
import { floorBounds } from '@app/features/floor-map/floors'
import { PlacementMap } from '@app/features/floor-map/placement-map'

// 登録の送信で、先に同じシールが登録されていたときの表示を比べるための仮のプレビュー。表示の方法が決まったら消す

const [west, south, east, north] = floorBounds('1')
const center: [number, number] = [(west + east) / 2, (south + north) / 2]
const noop = () => {}

const message = 'このシールは、ほかの人が先に登録していました。入力した内容は保存されていません。'
const link = (
  <a href="#" className="underline">
    登録された内容を見る
  </a>
)

/** コメントのステップまで入力した登録画面。slot ごとに差し込む */
function CommentStep({ top, nearButtons, overlay }: { top?: ReactNode; nearButtons?: ReactNode; overlay?: ReactNode }) {
  return (
    <main className="relative flex h-[680px] flex-col p-4">
      <header className="relative flex min-h-11 items-center justify-center">
        <BackButton className="absolute left-0" />
        <StepIndicator steps={['エリア', 'ピン', 'コメント']} completed="コメント" />
      </header>
      {top}
      <PlacementMap
        floor="1"
        area={center}
        placed={center}
        onFloorChange={noop}
        onAreaChange={noop}
        onPlace={noop}
        showFloorSlider={false}
        className="mt-4 h-auto min-h-0 flex-1"
      />
      <div className="flex flex-col gap-4 pt-4 pb-1">
        <Textarea aria-label="コメント" defaultValue="段差があります" rows={3} />
        {nearButtons}
        <div className="flex justify-center gap-4">
          {markKinds.map((kind) => (
            <BikkuriButton key={kind} variant={kind} disabled={nearButtons !== undefined} />
          ))}
        </div>
      </div>
      {overlay}
    </main>
  )
}

const meta = {
  title: '仮/登録済みのエラーの表示',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-md bg-background">
        <Story />
      </div>
    ),
  ],
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

export const インラインメッセージ: Story = {
  render: () => (
    <CommentStep
      nearButtons={
        <div role="alert" className="flex flex-col gap-1 border-l-4 border-foreground pl-3 text-sm">
          <p>{message}</p>
          {link}
        </div>
      }
    />
  ),
}

export const バナー: Story = {
  render: () => (
    <CommentStep
      top={
        <div role="alert" className="mt-4 flex flex-col gap-1 border-2 border-foreground bg-surface-hover p-3 text-sm">
          <p className="font-bold">登録できませんでした</p>
          <p>{message}</p>
          {link}
        </div>
      }
    />
  ),
}

export const モーダルダイアログ: Story = {
  render: () => (
    <CommentStep
      overlay={
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-foreground/40 p-6">
          <div role="alertdialog" aria-labelledby="already-title" className="flex flex-col gap-4 border-2 border-line bg-background p-5">
            <h2 id="already-title" className="text-lg font-bold">
              登録できませんでした
            </h2>
            <p className="text-sm">{message}</p>
            <button type="button" className="border-2 border-foreground bg-foreground px-4 py-2 text-background">
              登録された内容を見る
            </button>
          </div>
        </div>
      }
    />
  ),
}

export const エラーページ: Story = {
  render: () => (
    <main className="flex h-[680px] flex-col items-center justify-center gap-4 p-6 text-center">
      <p aria-hidden="true" className="text-6xl font-bold">
        ！
      </p>
      <h1 className="text-xl font-bold">このシールは登録済みです</h1>
      <p className="text-sm">{message}</p>
      <a href="#" className="border-2 border-foreground bg-foreground px-4 py-2 text-background">
        登録された内容を見る
      </a>
    </main>
  ),
}
