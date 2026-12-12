import type { Meta, StoryObj } from '@storybook/react-vite'
import { BackButton } from './back-button'
import { ScreenHeader } from './screen-header'

const meta = {
  title: 'UI/ScreenHeader',
  // 説明ページは screen-header.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: ScreenHeader,
  args: { title: '登録モード', light: false },
} satisfies Meta<typeof ScreenHeader>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const All: Story = {
  render: () => (
    <div className="flex max-w-md flex-col">
      <div className="bg-background px-4">
        <ScreenHeader title="登録モード">
          <BackButton />
        </ScreenHeader>
      </div>
      <div className="bg-background px-4">
        <ScreenHeader title="閲覧モード" />
      </div>
      <div className="bg-primary-deep px-4">
        <ScreenHeader title="登録モード" light />
      </div>
    </div>
  ),
}
