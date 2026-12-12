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
  { id: 'pen', floor: '1', position: at('1', 0.3, 0.4), kind: 'abunai', comment: '油性ペンが置きっぱなしで、キャップが外れている' },
  // 開いた pen の四角と重ならないよう、pen より下に置く
  { id: 'door', floor: '1', position: at('1', 0.8, 0.1), kind: 'magirawashii', comment: 'ドアが重くて開けにくい' },
  // 図面の上端の近くに置き、140 字のコメントを開くと、スマートフォンの縦向きで地図の上にはみ出す位置にする
  { id: 'long', floor: '1', position: at('1', 0.5, 0.95), kind: 'abunai', comment:
      '床がいつも水で濡れていて、とても滑りやすい。床の色が濃いので、濡れていても見た目ではほとんど分からない。今朝も急いでいた人が転びそうになって、持っていたマグカップを落としかけていた。ポットに水を入れて運ぶときにこぼれるらしい。滑り止めのマットを敷くか、注意の貼り紙を出してほしい。',
  },
  { id: 'stairs', floor: '2', position: at('2', 0.5, 0.5), kind: 'magirawashii', comment: '照明が暗くて、夜は足元がほとんど見えない。手すりも一部ぐらついているので、上り下りのときに危ない。早めに直してほしい。' },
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
 * E2E で確かめるための配置。使い方の例ではないので、サイドバーには出さない（tags の !dev）。
 * 1 階の図面の上端に、はみ出さない長さ（70 字）と、140 字よりはみ出す量の少ない長さ（120 字）を置く。
 * 研究棟の R6 と RF の同じ座標にびっくりを置き、同じ棟で図面の範囲の違う階に切り替えても地図が動かないことを確かめる
 * （本部棟の 1〜5 階は図面の範囲が同じなので、地図が動くかを見分けられない）
 */
export const TopEdge: Story = {
  tags: ['!dev'],
  args: {
    marks: [
      { id: 'half', floor: '1', position: at('1', 0.3, 0.95), kind: 'abunai', comment: 'プロジェクターの映像が柱に隠れて、後ろの席からは半分しか見えない。座ってから気づくことが多いので、席の近くに案内の表示があるととても助かる。' },
      { id: 'most', floor: '1', position: at('1', 0.7, 0.95), kind: 'abunai', comment:
          '自動ドアが反応するまでに少し時間がかかって、気づかずに進むと開ききる前のドアにぶつかりそうになる。台車を押しているときや、両手に荷物を持っているときは特に危ない。昼休みは通る人も多いので、誰かがけがをする前に、センサーの向きを直してほしい。',
      },
      { id: 'r6', floor: '6', position: at('R', 0.5, 0.5), kind: 'magirawashii', comment: '棚の上の段ボールが今にも落ちそう' },
      { id: 'rf', floor: 'R', position: at('R', 0.5, 0.5), kind: 'magirawashii', comment: '非常口の案内の明かりが消えている' },
    ],
  },
}
