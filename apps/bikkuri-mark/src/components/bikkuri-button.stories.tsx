import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { BikkuriButton } from './bikkuri-button'

const meta = {
  title: 'UI/BikkuriButton',
  // 説明ページは bikkuri-button.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: BikkuriButton,
  args: { label: '危ないよ', onClick: fn() },
  decorators: [
    (Story) => (
      <div className="p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BikkuriButton>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Disabled: Story = { args: { disabled: true } }

/** 種類ごとに並べる。種類の名前は仮で、3 つ目の種類は決まっていない */
export const All: Story = {
  render: (args) => (
    <div className="flex gap-4">
      <BikkuriButton {...args} label="危ないよ" />
      <BikkuriButton {...args} label="かいけつして" />
    </div>
  ),
}
