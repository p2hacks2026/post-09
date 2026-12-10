import type { Meta, StoryObj } from '@storybook/react-vite'
import { InlineMessage } from './inline-message'

const meta = {
  title: 'UI/InlineMessage',
  // 説明ページは inline-message.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: InlineMessage,
  args: { message: '登録できませんでした。時間をおいて、もう一度ボタンを押してください。' },
  decorators: [
    (Story) => (
      <div className="max-w-[360px] p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InlineMessage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** メッセージがないときも、1 行分の場所を取っておく。枠は場所を見せるためのもの */
export const Empty: Story = {
  args: { message: null },
  decorators: [
    (Story) => (
      <div className="outline-1 outline-dashed outline-line">
        <Story />
      </div>
    ),
  ],
}
