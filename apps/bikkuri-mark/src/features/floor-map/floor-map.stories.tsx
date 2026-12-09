import type { Meta, StoryObj } from '@storybook/react-vite'
import { floorIds } from './floors'
import { FloorMap } from './floor-map'
import { samplePins } from './pins'

const meta = {
  title: '画面の部品/FloorMap',
  component: FloorMap,
  args: { pins: samplePins, initialFloor: '1' },
  argTypes: {
    initialFloor: { control: 'select', options: floorIds },
    pins: { control: false, description: '地図に置くピン。例: `samplePins`' },
  },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="p-3">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FloorMap>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const NoPins: Story = { args: { pins: [] } }
