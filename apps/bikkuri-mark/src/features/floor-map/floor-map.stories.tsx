import type { Meta, StoryObj } from '@storybook/react-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import { FloorMap } from './floor-map'
import { useFloorTransition } from './use-floor-transition'
import { buildingBounds, buildingOf, floorIds } from './floors'

// 階の図面を、画面いっぱいの大きさで確かめるためのストーリー。閲覧用と登録用の地図はスマートフォンの幅で描くので、細部が見えない
const meta = {
  title: 'UI/FloorMap',
  // 説明ページは floor-map.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: FloorMap,
  // 細部を見られるように、拡大と縮小、移動を使えるようにする
  args: { floor: '3', transition: { shownFloor: '3', phase: 'idle' }, zoomable: true, onFloorChange: fn() },
  argTypes: { floor: { control: 'select', options: floorIds }, transition: { control: false } },
  // 説明ページでは、画面いっぱいの大きさの story が説明ページを覆わないよう、iframe の中に表示する
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '520px' } } },
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>()
    const transition = useFloorTransition(args.floor)
    const building = buildingOf(transition.shownFloor)
    return (
      <div className="h-screen">
        <FloorMap
          {...args}
          // 地図は最初の範囲を映し続けるので、棟が変わったら作り直して、その棟の全体を映す
          key={building}
          transition={transition}
          bounds={buildingBounds(building)}
          className="h-full"
          onFloorChange={(floor) => {
            args.onFloorChange(floor)
            updateArgs({ floor })
          }}
        />
      </div>
    )
  },
} satisfies Meta<typeof FloorMap>

export default meta

type Story = StoryObj<typeof meta>

/** 階の全体。スライダーで階を切り替え、ピンチやホイールで拡大と縮小、ドラッグで移動する */
export const Preview: Story = {}
