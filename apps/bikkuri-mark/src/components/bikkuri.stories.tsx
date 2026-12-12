import type { Meta, StoryObj } from '@storybook/react-vite'
import { markKinds } from '@shared/entity/mark/mark'
import { Bikkuri } from './bikkuri'

const kinds = [null, ...markKinds]

const meta = {
  title: 'UI/Bikkuri',
  // 説明ページは bikkuri.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: Bikkuri,
  args: { kind: 'abunai', size: '100px', outlined: false, open: false },
  argTypes: {
    kind: { control: 'select', options: kinds },
    children: { control: false, description: '開いたときに吹き出しの中に表示するもの。例: `<span>コメント</span>`' },
  },
  decorators: [
    (Story) => (
      <div className="flex bg-backdrop p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Bikkuri>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Outlined: Story = { args: { outlined: true } }

export const Open: Story = { args: { outlined: true, open: true, children: '油性ペンが置きっぱなしで、キャップが外れている' } }

/** 種類を選ぶ前と、種類ごとの「！」を、縁のない形と、縁を付けて地図での大きさにした形で並べる */
export const All: Story = {
  render: (args) => (
    <div className="flex items-end gap-6">
      {kinds.map((kind) => (
        <Bikkuri key={String(kind)} {...args} kind={kind} />
      ))}
      {kinds.map((kind) => (
        <Bikkuri key={String(kind)} {...args} kind={kind} size="70px" outlined />
      ))}
    </div>
  ),
}
