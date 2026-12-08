import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { BikkuriButton } from './bikkuri-button'

const meta = {
  title: 'components/BikkuriButton',
  component: BikkuriButton,
  args: { label: '危ないよ', onClick: fn() },
} satisfies Meta<typeof BikkuriButton>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Disabled: Story = { args: { disabled: true } }

// 種類の名前は仮。ボタンを並べるのは画面の側
export const All: Story = {
  render: (args) => (
    <div className="flex gap-4">
      <BikkuriButton {...args} label="危ないよ" />
      <BikkuriButton {...args} label="かいけつして" />
    </div>
  ),
}
