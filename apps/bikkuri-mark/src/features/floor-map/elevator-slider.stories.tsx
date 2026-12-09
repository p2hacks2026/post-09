import type { Meta, StoryObj } from '@storybook/react-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import { ElevatorSlider } from './elevator-slider'
import { buildings, floorIds, floorLabels, type FloorId } from './floors'

const meta = {
  title: 'UI/ElevatorSlider',
  // 説明ページは elevator-slider.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: ElevatorSlider<FloorId>,
  args: { groups: buildings, labels: floorLabels, value: '1', onChange: fn() },
  argTypes: {
    value: { control: 'select', options: floorIds },
    groups: { control: false, description: '棟ごとの階。例: `[[\'1\', \'2\'], [\'6\']]`' },
    labels: { control: false, description: '階ごとの表示名。例: `{ \'6\': \'R6\' }`' },
  },
  // 選んでいる階は使う側が持つので、ここでは args に持たせる
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>()
    return (
      <div className="p-4">
        <ElevatorSlider
          {...args}
          onChange={(value) => {
            args.onChange(value)
            updateArgs({ value })
          }}
        />
      </div>
    )
  },
} satisfies Meta<typeof ElevatorSlider<FloorId>>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** 研究棟の階を選んでいる */
export const Research: Story = { args: { value: '7' } }
