import type { Meta, StoryObj } from '@storybook/react-vite'
import { Logo } from './logo'

const meta = {
  title: 'UI/Logo',
  // 説明ページは logo.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: Logo,
  args: { light: false },
} satisfies Meta<typeof Logo>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="bg-background p-4">
        <Story />
      </div>
    ),
  ],
}

/** 橙の背景の上に置くときは、白にする */
export const Light: Story = {
  args: { light: true },
  decorators: [
    (Story) => (
      <div className="bg-primary-deep p-4">
        <Story />
      </div>
    ),
  ],
}

export const All: Story = {
  render: (args) => (
    <div className="flex flex-col">
      <div className="bg-background p-4">
        <Logo {...args} light={false} />
      </div>
      <div className="bg-primary-deep p-4">
        <Logo {...args} light />
      </div>
    </div>
  ),
}
