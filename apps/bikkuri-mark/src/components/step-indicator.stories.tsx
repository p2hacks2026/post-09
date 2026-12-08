import type { Meta, StoryObj } from '@storybook/react-vite'
import { StepIndicator } from './step-indicator'

const steps = ['エリア', 'ピン', 'コメント'] as const

const meta = {
  title: 'UI/StepIndicator',
  // 説明ページは step-indicator.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: StepIndicator,
  args: { steps, completed: null },
  argTypes: {
    steps: { control: 'object' },
    completed: { control: 'select', options: [null, ...steps] },
  },
  decorators: [
    (Story) => (
      <div className="p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StepIndicator<(typeof steps)[number]>>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const NoneCompleted: Story = { args: { completed: null } }

export const SomeCompleted: Story = { args: { completed: 'エリア' } }

export const AllCompleted: Story = { args: { completed: 'コメント' } }

/** 1 つも完了していない状態から、すべて完了した状態までを並べる。completed の選択肢を steps の値に絞るため、args ではなく steps から並べる */
export const All: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {[null, ...steps].map((completed) => (
        <StepIndicator key={completed ?? 'none'} {...args} completed={completed} />
      ))}
    </div>
  ),
}
