import type { Meta, StoryObj } from '@storybook/react-vite'
import { markKinds } from '@shared/entity/mark/mark'
import { ErrorScreen } from './error-screen'

const meta = {
  title: 'UI/ErrorScreen',
  // 説明ページは error-screen.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: ErrorScreen,
  args: {
    character: 'tsukaenai',
    title: 'このシールは登録済みです！',
    description: ['書いていただいた内容は、', '保存できませんでした'],
    action: <a href="#">トップページへ</a>,
  },
  argTypes: {
    character: { control: 'select', options: markKinds },
    action: { control: false, description: '次の操作のリンク。例: `<Link to="/">トップページへ</Link>`' },
  },
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '640px' } } },
} satisfies Meta<typeof ErrorScreen>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
