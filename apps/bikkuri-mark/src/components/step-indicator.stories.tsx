import type { Meta, StoryObj } from '@storybook/react-vite'
import { StepIndicator } from './step-indicator'

const steps = ['入力', '確認', '完了'] as const

const meta = {
  title: 'UI/StepIndicator',
  // 説明ページは step-indicator.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: StepIndicator,
  args: { steps, current: '入力' },
  argTypes: {
    steps: { control: 'object' },
    current: { control: 'select', options: steps },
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

export const First: Story = { args: { current: '入力' } }

export const Middle: Story = { args: { current: '確認' } }

export const Last: Story = { args: { current: '完了' } }

/** 1 番目から最後までの進み方を並べる。current の選択肢を steps の値に絞るため、args ではなく steps から並べる */
export const All: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {steps.map((step) => (
        <StepIndicator key={step} {...args} current={step} />
      ))}
    </div>
  ),
}
