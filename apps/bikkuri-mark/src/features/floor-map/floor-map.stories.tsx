import type { Meta, StoryObj } from '@storybook/react-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import { FloorMap } from './floor-map'
import { floorIds } from './floors'

// 階の図面を、画面いっぱいの大きさで確かめるためのストーリー。閲覧用と登録用の地図はスマートフォンの幅で描くので、細部が見えない
const meta = {
  title: 'UI/FloorMap',
  // 図面を確かめるためだけのストーリーなので、説明ページは作らない
  tags: ['!autodocs'],
  component: FloorMap,
  // 細部を見られるように、拡大と縮小、移動を使えるようにする
  args: { floor: '3', zoomable: true, onFloorChange: fn() },
  argTypes: { floor: { control: 'select', options: floorIds } },
  parameters: { layout: 'fullscreen' },
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>()
    return (
      <div className="h-screen">
        <FloorMap
          {...args}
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
