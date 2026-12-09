import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { BackButton } from './back-button'

const meta = {
  title: 'UI/BackButton',
  // 説明ページは back-button.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: BackButton,
  args: { onClick: fn() },
  decorators: [
    (Story) => (
      <div className="p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BackButton>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Disabled: Story = { args: { disabled: true } }

export const All: Story = {
  render: (args) => (
    <div className="flex gap-4">
      <BackButton {...args} />
      <BackButton {...args} disabled />
    </div>
  ),
}
