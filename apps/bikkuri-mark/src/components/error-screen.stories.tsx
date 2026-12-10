import type { Meta, StoryObj } from '@storybook/react-vite'
import { ErrorScreen } from './error-screen'

const meta = {
  title: 'UI/ErrorScreen',
  // 説明ページは error-screen.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: ErrorScreen,
  args: {
    title: 'このシール、もう登録ずみだった！',
    description: '書いてくれた内容は保存できなかったよ。ごめんね',
    action: <a href="#">トップページへ</a>,
  },
  argTypes: {
    action: { control: false, description: '次の操作のリンク。例: `<Link to="/">トップページへ</Link>`' },
  },
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '520px' } } },
} satisfies Meta<typeof ErrorScreen>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
