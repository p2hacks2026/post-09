import type { Meta, StoryObj } from '@storybook/react-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import { bikkuriKindIds } from '@app/components/bikkuri-kinds'
import { BikkuriMarker } from './bikkuri-marker'

/** 上限の 140 字のコメント */
const longComment =
  '床がいつも水で濡れていて、とても滑りやすい。床の色が濃いので、濡れていても見た目ではほとんど分からない。今朝も急いでいた人が転びそうになって、持っていたマグカップを落としかけていた。ポットに水を入れて運ぶときにこぼれるらしい。滑り止めのマットを敷くか、注意の貼り紙を出してほしい。'

const meta = {
  title: 'UI/BikkuriMarker',
  // 説明ページは bikkuri-marker.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: BikkuriMarker,
  args: { kind: 'abunai', comment: '油性ペンが置きっぱなしで、キャップが外れている', open: false, onToggle: fn() },
  argTypes: {
    kind: { control: 'select', options: bikkuriKindIds },
  },
  decorators: [
    (Story) => (
      <div className="p-4">
        <Story />
      </div>
    ),
  ],
  // 開いているかは使う側が持つので、ここでは args に持たせる
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>()
    return (
      <BikkuriMarker
        {...args}
        onToggle={() => {
          args.onToggle()
          updateArgs({ open: !args.open })
        }}
      />
    )
  },
} satisfies Meta<typeof BikkuriMarker>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Closed: Story = { args: { open: false } }

export const Open: Story = { args: { open: true } }

/** 全角 140 字のコメントを開いた状態 */
export const LongComment: Story = { args: { open: true, comment: longComment } }

/** 閉じた状態と開いた状態を並べる */
export const All: Story = {
  render: (args) => (
    <div className="flex items-end gap-6">
      <BikkuriMarker {...args} open={false} />
      <BikkuriMarker {...args} open />
      <BikkuriMarker {...args} open comment={longComment} />
    </div>
  ),
}
