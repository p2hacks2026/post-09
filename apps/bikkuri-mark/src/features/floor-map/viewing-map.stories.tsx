import type { Meta, StoryObj } from '@storybook/react-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import { floorBounds, floorIds, type FloorId } from './floors'
import { ViewingMap, type ViewingMark } from './viewing-map'

/** 階の範囲の中の位置。x と y は、範囲の左下を 0、右上を 1 とした割合 */
function at(floor: FloorId, x: number, y: number): [number, number] {
  const [west, south, east, north] = floorBounds(floor)
  return [west + (east - west) * x, south + (north - south) * y]
}

const marks: ViewingMark[] = [
  { id: 'pen', floor: '1', position: at('1', 0.3, 0.4), kind: 'abunai', comment: 'ホワイトボードの横に油性ペンが置いてある' },
  // 開いた pen の四角と重ならないよう、pen より下に置く
  { id: 'door', floor: '1', position: at('1', 0.8, 0.1), kind: 'kaiketsu', comment: 'ドアが重くて開けにくい' },
  // 地図の上端の近くに置き、開くと地図の外にはみ出す位置にする
  { id: 'long', floor: '1', position: at('1', 0.5, 0.95), kind: 'abunai', comment: 'あ'.repeat(140) },
  { id: 'stairs', floor: '2', position: at('2', 0.5, 0.5), kind: 'kaiketsu', comment: '階段の照明が暗い' },
]

const meta = {
  title: 'UI/ViewingMap',
  // 説明ページは viewing-map.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: ViewingMap,
  args: { floor: '1', marks, openId: null, onFloorChange: fn(), onOpenChange: fn() },
  argTypes: {
    floor: { control: 'select', options: floorIds },
    marks: { control: 'object' },
    openId: { control: 'select', options: [null, ...marks.map((mark) => mark.id)] },
  },
  parameters: { layout: 'fullscreen' },
  // 状態は使う側が持つので、ここでは args に持たせる
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>()
    return (
      <div className="p-3">
        <ViewingMap
          {...args}
          onFloorChange={(floor) => {
            args.onFloorChange(floor)
            updateArgs({ floor })
          }}
          onOpenChange={(openId) => {
            args.onOpenChange(openId)
            updateArgs({ openId })
          }}
        />
      </div>
    )
  },
} satisfies Meta<typeof ViewingMap>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

/**
 * 図面の上端に、高さの違うコメントのびっくりを並べる。開いた四角が地図の上にはみ出すときだけ、はみ出した分だけ地図を動かす。
 * スマートフォンの幅では、20 字と 70 字ははみ出さず、120 字と 140 字ははみ出す（はみ出す量が違う）
 */
export const TopEdge: Story = {
  args: {
    marks: [
      { id: 'short', floor: '1', position: at('1', 0.15, 0.95), kind: 'abunai', comment: 'う'.repeat(20) },
      { id: 'half', floor: '1', position: at('1', 0.38, 0.95), kind: 'abunai', comment: 'い'.repeat(70) },
      { id: 'most', floor: '1', position: at('1', 0.62, 0.95), kind: 'abunai', comment: 'え'.repeat(120) },
      { id: 'full', floor: '1', position: at('1', 0.85, 0.95), kind: 'abunai', comment: 'あ'.repeat(140) },
    ],
  },
}
