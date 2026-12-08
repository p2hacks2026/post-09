import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { Textarea } from './textarea'

// 140 字の例文。既定の rows で全文がスクロールせずに表示されるかを確かめるために使う
const text140 =
  '今日の帰り道、駅前の交差点で自転車が急に飛び出してきて、思わず声が出てしまった。信号は青だったのに、向こうはスマホを見ながら走っていたみたいだ。ぶつからなかったから良かったけれど、心臓がまだどきどきしている。明日からは少し早めに家を出て、あの交差点では周りをよく見て渡ろうと思う。'

const meta = {
  title: 'UI/Textarea',
  // 説明ページは textarea.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: Textarea,
  args: { 'aria-label': 'テキスト', placeholder: '何を書けばよいかをここに表示する', onChange: fn() },
  decorators: [
    // 一般的なスマホの幅で表示する
    (Story) => (
      <div className="p-4">
        <div className="w-[360px]">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Filled: Story = { args: { defaultValue: text140 } }

export const Disabled: Story = { args: { disabled: true, defaultValue: text140 } }

export const All: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <Textarea {...args} />
      <Textarea {...args} defaultValue={text140} />
      <Textarea {...args} defaultValue={text140} disabled />
    </div>
  ),
}
