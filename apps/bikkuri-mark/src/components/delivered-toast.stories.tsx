import type { Meta, StoryObj } from '@storybook/react-vite'
import { DeliveredToast } from './delivered-toast'

const meta = {
  title: 'UI/DeliveredToast',
  // 説明ページは delivered-toast.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: DeliveredToast,
  decorators: [
    (Story) => (
      <div className="bg-background p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DeliveredToast>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
