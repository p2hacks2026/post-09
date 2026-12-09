import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { floorIds } from './floors'
import { PlacementMap } from './placement-map'

const meta = {
  title: '画面の部品/PlacementMap',
  component: PlacementMap,
  args: { initialFloor: '1', onChange: fn() },
  argTypes: {
    initialFloor: { control: 'select', options: floorIds },
  },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div className="p-3">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PlacementMap>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
