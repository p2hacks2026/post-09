import type { Meta, StoryObj } from '@storybook/react-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import { floorIds } from './floors'
import { PlacementMap } from './placement-map'

const meta = {
  title: 'UI/PlacementMap',
  // 説明ページは placement-map.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: PlacementMap,
  args: {
    floor: '1',
    area: null,
    placed: null,
    onFloorChange: fn(),
    onAreaChange: fn(),
    onPlace: fn(),
  },
  argTypes: {
    floor: { control: 'select', options: floorIds },
    area: { control: false },
    placed: { control: false },
  },
  parameters: { layout: 'fullscreen' },
  // 状態は使う側が持つので、ここでは args に持たせる
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>()
    return (
      <div className="flex flex-col gap-3 p-3">
        <PlacementMap
          {...args}
          onFloorChange={(floor) => {
            args.onFloorChange(floor)
            updateArgs({ floor, area: null, placed: null })
          }}
          onAreaChange={(area) => {
            args.onAreaChange(area)
            updateArgs({ area })
          }}
          onPlace={(placed) => {
            args.onPlace(placed)
            updateArgs({ placed })
          }}
        />
        {/* ステップを戻すボタンの置き場所は決まっていないので、ここでは地図の下に仮に置く */}
        <button
          type="button"
          disabled={!args.area}
          onClick={() => updateArgs({ area: null, placed: null })}
          className="self-start border-2 border-line bg-background px-3 py-1 text-body-s text-foreground hover:bg-surface-hover disabled:opacity-50"
        >
          戻る
        </button>
      </div>
    )
  },
} satisfies Meta<typeof PlacementMap>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
